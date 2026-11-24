// RevenueCat: with Expo's default `singleTask`, a Play purchase is cancelled if
// the user leaves the app mid-flow (a bank app for 3DS/UPI approval, say) and
// comes back through the launcher. `singleTop` keeps the purchase alive.
// Safe here because no auth flow redirects back through a deep link: Google
// sign-in is native, and notification taps / goodpartner:// links still land
// on the running activity via onNewIntent.
const { withAndroidManifest, AndroidConfig } = require('expo/config-plugins')

module.exports = function withAndroidLaunchMode(config, launchMode = 'singleTop') {
  return withAndroidManifest(config, (cfg) => {
    const activity = AndroidConfig.Manifest.getMainActivityOrThrow(cfg.modResults)
    activity.$['android:launchMode'] = launchMode
    return cfg
  })
}
