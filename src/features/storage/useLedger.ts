import {useSyncExternalStore} from 'react'
import {repository} from './repository'
export function useLedger(){return useSyncExternalStore(repository.subscribe,repository.get)}
