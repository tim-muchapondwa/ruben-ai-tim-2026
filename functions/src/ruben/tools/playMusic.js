import { controlSpotifyPlayback } from '../../integrations/spotify.js'

export async function playMusic(db, userId, args, context) {
  return controlSpotifyPlayback(
    db,
    userId,
    args.control,
    context.spotifyClientId,
    context.spotifyClientSecret,
  )
}
