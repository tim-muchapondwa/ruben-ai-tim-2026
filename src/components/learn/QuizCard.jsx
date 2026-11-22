import { useState } from 'react'
import { Check, RotateCcw, X } from 'lucide-react'
import Button from '@/components/ui/Button'
import GlassPanel from '@/components/ui/GlassPanel'

export default function QuizCard({ quiz }) {
  const [selected, setSelected] = useState(null)
  const answered = selected !== null
  const correct = selected === quiz.answer

  return (
    <GlassPanel tier={1} className="learn-quiz">
      <span className="learn-eyebrow">QUICK CHECK</span>
      <h2>{quiz.question}</h2>
      <div className="learn-quiz__options" role="group" aria-label="Choose an answer">
        {quiz.options.map((option, index) => {
          const isCorrect = answered && index === quiz.answer
          const isWrong = answered && selected === index && !correct
          return (
            <button
              key={option}
              className={`learn-quiz__option${isCorrect ? ' is-correct' : ''}${isWrong ? ' is-wrong' : ''}`}
              type="button"
              disabled={answered}
              aria-pressed={selected === index}
              onClick={() => setSelected(index)}
            >
              <span>{option}</span>
              {isCorrect && <Check size={16} aria-hidden="true" />}
              {isWrong && <X size={16} aria-hidden="true" />}
            </button>
          )
        })}
      </div>
      {answered && (
        <div className={`learn-quiz__feedback${correct ? ' is-correct' : ' is-wrong'}`}>
          <p role="status">{correct ? 'That’s it.' : 'Not quite.'} {quiz.explanation}</p>
          <Button variant="ghost" onClick={() => setSelected(null)}>
            <RotateCcw size={14} aria-hidden="true" />
            Try again
          </Button>
        </div>
      )}
    </GlassPanel>
  )
}
