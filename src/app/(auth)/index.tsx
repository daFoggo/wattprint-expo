// "/" for a signed-out user renders sign-in itself. A <Redirect> is not safe here: after the guard
// removes (app), this screen can mount unfocused with no focus event, and the redirect never runs.
export { SignInScreen as default } from '@/screens/auth/sign-in-screen';
