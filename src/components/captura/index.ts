import { lazy } from 'react'

/** The camera and the cropper only download when someone is about to use them. */
export const CaptureDialog = lazy(() => import('./CaptureDialog'))
