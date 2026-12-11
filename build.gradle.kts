plugins {
    kotlin("jvm") version "2.1.0" apply false
    kotlin("android") version "2.1.0" apply false
    kotlin("plugin.compose") version "2.1.0" apply false
    id("com.android.application") version "8.13.0" apply false
}

allprojects {
    group = "com.ekipman"
    version = "1.0.0"
}
