package com.sbx.notes

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import com.sbx.notes.api.DefaultApi
import com.sbx.notes.data.ApiFactory
import com.sbx.notes.ui.navigation.AppNavigation

class MainActivity : ComponentActivity() {
    private lateinit var api: DefaultApi

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        api = ApiFactory.create(BuildConfig.BASE_URL)
        setContent { AppNavigation() }
    }
}
