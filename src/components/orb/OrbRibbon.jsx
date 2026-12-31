import { useEffect, useRef } from 'react'
import { MicOff } from 'lucide-react'

const vertexShader = `
attribute vec2 a_position;
void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`

const fragmentShader = `
precision mediump float;
uniform vec2 u_resolution;
uniform float u_time;
uniform float u_level;
uniform float u_motion;
uniform float u_red;

void main() {
  vec2 point = (gl_FragCoord.xy / u_resolution) * 2.0 - 1.0;
  point.x *= u_resolution.x / u_resolution.y;
  float radius = length(point);
  float angle = atan(point.y, point.x);
  float phase = u_time * (0.32 + u_motion * 0.5);
  float swell = u_level * 0.025;
  float outer = 0.48 + 0.055 * sin(angle * 3.0 + phase)
    + 0.025 * sin(angle * 7.0 - phase * 1.3) + swell;
  float inner = 0.29 + 0.035 * sin(angle * 2.0 - phase * 0.8) - swell;
  float ribbonOne = 1.0 - smoothstep(0.012, 0.055, abs(radius - outer));
  float ribbonTwo = 1.0 - smoothstep(0.01, 0.045, abs(radius - inner));
  float highlight = pow(max(0.0, sin(angle * 2.0 + phase + 1.0)), 12.0);
  float sphere = 1.0 - smoothstep(0.73, 0.77, radius);
  vec3 tint = mix(vec3(0.94), vec3(1.0, 0.28, 0.28), u_red);
  vec3 color = vec3(0.018, 0.018, 0.018)
    + tint * (ribbonOne * 0.68 + ribbonTwo * 0.38 + highlight * 0.2);
  float edgeLight = (1.0 - smoothstep(0.67, 0.73, radius)) * 0.16;
  color += vec3(edgeLight);
  gl_FragColor = vec4(color, sphere);
}
`

const motionByState = {
  idle: 0.1,
  listening: 0.8,
  thinking: 1.2,
  speaking: 1.5,
  muted: 0,
  error: 0.2,
}

function createShader(gl, type, source) {
  const shader = gl.createShader(type)
  if (!shader) throw new Error('WebGL could not allocate an orb shader.')
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader) || 'Unknown shader compilation error.'
    gl.deleteShader(shader)
    throw new Error(message)
  }
  return shader
}

function createProgram(gl) {
  const program = gl.createProgram()
  if (!program) throw new Error('WebGL could not allocate an orb program.')
  const vertex = createShader(gl, gl.VERTEX_SHADER, vertexShader)
  const fragment = createShader(gl, gl.FRAGMENT_SHADER, fragmentShader)
  gl.attachShader(program, vertex)
  gl.attachShader(program, fragment)
  gl.linkProgram(program)
  gl.deleteShader(vertex)
  gl.deleteShader(fragment)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const message = gl.getProgramInfoLog(program) || 'Unknown shader link error.'
    gl.deleteProgram(program)
    throw new Error(message)
  }
  return program
}

export default function OrbRibbon({ state, size, audioLevel = 0, onUnavailable }) {
  const canvasRef = useRef(null)
  const propsRef = useRef({ state, audioLevel })

  useEffect(() => {
    propsRef.current = { state, audioLevel }
  }, [state, audioLevel])

  useEffect(() => {
    const canvas = canvasRef.current
    const gl = canvas?.getContext('webgl', {
      alpha: true,
      antialias: false,
      powerPreference: 'low-power',
    })
    if (!canvas || !gl) {
      onUnavailable()
      return undefined
    }

    let program
    let animationFrame = 0
    let startTime = performance.now()
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5)
      const width = Math.max(1, Math.round(canvas.clientWidth * ratio))
      const height = Math.max(1, Math.round(canvas.clientHeight * ratio))
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
        gl.viewport(0, 0, width, height)
      }
    }

    try {
      program = createProgram(gl)
      gl.useProgram(program)
      const position = gl.getAttribLocation(program, 'a_position')
      const buffer = gl.createBuffer()
      if (position < 0 || !buffer) throw new Error('WebGL could not initialize the orb geometry.')
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
        -1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1,
      ]), gl.STATIC_DRAW)
      gl.enableVertexAttribArray(position)
      gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
    } catch (error) {
      console.error('The WebGL orb could not initialize; using version A instead.', error)
      onUnavailable()
      return undefined
    }

    const uniforms = {
      resolution: gl.getUniformLocation(program, 'u_resolution'),
      time: gl.getUniformLocation(program, 'u_time'),
      level: gl.getUniformLocation(program, 'u_level'),
      motion: gl.getUniformLocation(program, 'u_motion'),
      red: gl.getUniformLocation(program, 'u_red'),
    }
    const draw = (now) => {
      resize()
      const { state: currentState, audioLevel: level } = propsRef.current
      gl.uniform2f(uniforms.resolution, canvas.width, canvas.height)
      gl.uniform1f(uniforms.time, (now - startTime) / 1000)
      gl.uniform1f(uniforms.level, currentState === 'listening' ? level : 0)
      gl.uniform1f(uniforms.motion, motionByState[currentState] ?? motionByState.idle)
      gl.uniform1f(uniforms.red, ['muted', 'error'].includes(currentState) ? 1 : 0)
      gl.drawArrays(gl.TRIANGLES, 0, 6)
      animationFrame = window.requestAnimationFrame(draw)
    }
    const handleContextLost = (event) => {
      event.preventDefault()
      onUnavailable()
    }
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resize)
    observer?.observe(canvas)
    if (!observer) window.addEventListener('resize', resize)
    canvas.addEventListener('webglcontextlost', handleContextLost)
    resize()
    animationFrame = window.requestAnimationFrame(draw)

    return () => {
      window.cancelAnimationFrame(animationFrame)
      observer?.disconnect()
      if (!observer) window.removeEventListener('resize', resize)
      canvas.removeEventListener('webglcontextlost', handleContextLost)
      if (program) gl.deleteProgram(program)
    }
  }, [onUnavailable])

  return (
    <span className={`orb-ribbon orb-ribbon--${state}`} style={{ '--orb-size': `${size}px` }}>
      <canvas ref={canvasRef} className="orb-ribbon__canvas" aria-hidden="true" />
      {state === 'muted' && <MicOff className="orb-visual__mute" aria-hidden="true" />}
    </span>
  )
}
