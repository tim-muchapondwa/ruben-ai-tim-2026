import { requestLiveData } from './liveData'

export function getFeed() {
  return requestLiveData('feed')
}
