package com.sbx.notes.ui.health

import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Button
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag

const val HEALTH_SCREEN_TAG = "health_screen"

@Composable
fun HealthScreen(onOpenNotes: () -> Unit, modifier: Modifier = Modifier) {
    Column(modifier = modifier.testTag(HEALTH_SCREEN_TAG)) {
        Text("Health")
        Button(onClick = onOpenNotes) { Text("Notes") }
    }
}
