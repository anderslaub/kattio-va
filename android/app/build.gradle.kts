plugins {
  alias(libs.plugins.android.application)
}

val appVersion = "0.5"

android {
  namespace = "io.github.anderslaub.kattio"
  compileSdk = 36
  ndkVersion = "29.0.14206865"
  defaultConfig {
    applicationId = "io.github.anderslaub.kattio"
    // Android 8: the car app library's minimum, and what the assistant role needs
    minSdk = 26
    targetSdk = 36
    versionCode = 5
    versionName = appVersion
    externalNativeBuild { cmake { arguments += "-DANDROID_STL=c++_static" } }
    ndk { abiFilters += listOf("arm64-v8a", "armeabi-v7a", "x86_64") }
  }

  // The Google Play upload key, when this machine has one (kattio.upload.* in ~/.gradle/gradle.properties, see
  // README.md); otherwise release builds are signed with the debug key, for installing by hand.
  val upload = providers.gradleProperty("kattio.upload.storeFile").orNull
  signingConfigs {
    if (upload != null) {
      create("upload") {
        storeFile = file(upload)
        storePassword = providers.gradleProperty("kattio.upload.storePassword").get()
        keyAlias = providers.gradleProperty("kattio.upload.keyAlias").get()
        keyPassword = providers.gradleProperty("kattio.upload.keyPassword").get()
      }
    }
  }
  buildTypes {
    release {
      isMinifyEnabled = false
      signingConfig = signingConfigs.getByName(if (upload != null) "upload" else "debug")
    }
  }
  compileOptions {
    sourceCompatibility = JavaVersion.VERSION_17
    targetCompatibility = JavaVersion.VERSION_17
  }
  externalNativeBuild {
    cmake {
      path = file("src/main/cpp/CMakeLists.txt")
      version = "3.31.6"
    }
  }
  buildFeatures { buildConfig = true }
}

kotlin {
  jvmToolchain(17)
}

// the release build also as app/build/outputs/kattio/kattio-<version>.apk
val namedApk = tasks.register<Copy>("namedReleaseApk") {
  from(layout.buildDirectory.file("outputs/apk/release/app-release.apk"))
  into(layout.buildDirectory.dir("outputs/kattio"))
  val name = "kattio-$appVersion.apk"
  rename { name }
}
tasks.matching { it.name == "assembleRelease" }.configureEach { finalizedBy(namedApk) }
// and the bundle for Google Play as app/build/outputs/kattio/kattio-<version>.aab
val namedBundle = tasks.register<Copy>("namedReleaseBundle") {
  from(layout.buildDirectory.file("outputs/bundle/release/app-release.aab"))
  into(layout.buildDirectory.dir("outputs/kattio"))
  val name = "kattio-$appVersion.aab"
  rename { name }
}
tasks.matching { it.name == "bundleRelease" }.configureEach { finalizedBy(namedBundle) }

dependencies {
  implementation(libs.androidx.core.ktx)
  implementation(libs.androidx.activity)
  implementation(libs.androidx.webkit)
  implementation(libs.car.app)
  implementation(libs.car.app.projected)
  implementation(libs.media3.exoplayer)
  implementation(libs.okhttp)
  testImplementation(libs.junit)
}
