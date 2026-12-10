import { router, useLocalSearchParams } from 'expo-router'
import { useEffect } from 'react'

import { useAuth } from '@/lib/auth'
import { SignIn, type SignInWhy } from '@/ui/sign-in'

/** The sign-in sheet. It closes itself once you're in, back to what you were doing. */
export default function SignInScreen() {
  const { why } = useLocalSearchParams<{ why?: SignInWhy }>()
  const { signedIn } = useAuth()
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'))

  useEffect(() => {
    if (signedIn) close()
  }, [signedIn])

  return <SignIn why={why === 'start' || why === 'alerts' ? why : 'account'} onClose={close} />
}
