import { getYouTubePicks } from '../../integrations/youtube.js'

export async function getYoutubePicks(db, _userId, _args, context) {
  const videos = await getYouTubePicks(db, context.youtubeApiKey)
  return { videos }
}
