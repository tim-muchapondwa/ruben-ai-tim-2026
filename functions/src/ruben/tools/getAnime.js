import { getAniListData } from '../../integrations/anilist.js'

export async function getAnime(db) {
  const releases = await getAniListData(db)
  return { releases }
}
