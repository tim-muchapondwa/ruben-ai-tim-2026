export function formatToolResult(name, result) {
  if (name === 'get_scores') {
    const matches = result.matches
    return {
      result: `${matches.length} fixture${matches.length === 1 ? '' : 's'}`,
      details: matches.slice(0, 5).map((match) => `${match.title} · ${match.score} · ${match.detail}`),
    }
  }
  if (name === 'get_anime') {
    const releases = result.releases
    return {
      result: `${releases.length} upcoming release${releases.length === 1 ? '' : 's'}`,
      details: releases.slice(0, 5).map((release) => `${release.title} · ${release.detail}`),
    }
  }
  if (name === 'get_youtube_picks') {
    const videos = result.videos
    return {
      result: `${videos.length} video pick${videos.length === 1 ? '' : 's'}`,
      details: videos.slice(0, 5).map((video) => `${video.title} · ${video.channel}`),
    }
  }
  if (name === 'play_music') {
    return {
      result: result.track?.title
        ? `${result.action}: ${result.track.title}`
        : `${result.action} requested`,
      details: result.track ? [result.track.artist, result.playing ? 'Playing' : 'Paused'] : [],
    }
  }
  if (name === 'search_web') {
    return {
      result: result.sources?.length ? `Found ${result.sources.length} sources` : 'Search complete',
      details: (result.sources ?? []).slice(0, 5).map((source) => source.title),
    }
  }
  if (name === 'summarize_page') {
    return { result: 'Page summarized', details: [result.url] }
  }
  if (name === 'read_calendar') {
    if (!result.connected) {
      return { result: 'Not connected', details: ['Connect Google Calendar in Integrations first.'] }
    }
    return {
      result: `${result.events.length} event${result.events.length === 1 ? '' : 's'}`,
      details: result.events.map((event) => `${event.start} · ${event.title}`),
    }
  }
  if (name === 'add_event') {
    return result.confirmationRequired
      ? { result: 'Awaiting confirmation', details: [result.event.title, result.event.start] }
      : { result: 'Not connected', details: ['Connect Google Calendar in Integrations first.'] }
  }
  if (name === 'get_exam_timetable') {
    const exams = result.exams
    return {
      result: exams.length ? `${exams.length} exam${exams.length === 1 ? '' : 's'}` : 'No exams found',
      details: exams.map((exam) => `${exam.date} · ${exam.time} · ${exam.title}`),
    }
  }
  return { result: 'Task added', details: [result.title, `Priority: ${result.priority}`] }
}
