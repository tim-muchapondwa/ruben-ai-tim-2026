import { requestLiveData } from './liveData'

export function getMedia() {
  return requestLiveData('media')
}
