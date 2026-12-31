import { getFootballData } from '../../integrations/football.js'

export async function getScores(db, _userId, _args, context) {
  const matches = await getFootballData(db, context.footballApiKey)
  return { matches }
}
