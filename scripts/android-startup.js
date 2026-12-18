const fs = require('fs');
const file = 'android/app/src/main/res/values/styles.xml';
let styles = fs.readFileSync(file, 'utf8');
styles = styles.replace('<item name="android:background">@null</item>', '<item name="android:windowBackground">#F5F3FF</item>');
styles = styles.replace('<item name="android:background">@drawable/splash</item>',
  '<item name="windowSplashScreenBackground">#F5F3FF</item>\n        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>');
fs.writeFileSync(file, styles);
