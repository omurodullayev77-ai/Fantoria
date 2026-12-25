# Keep WebView JS interfaces and WebKit AssetLoader classes safe under R8
-keepattributes *Annotation*
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class androidx.webkit.** { *; }
-dontwarn android.webkit.**
