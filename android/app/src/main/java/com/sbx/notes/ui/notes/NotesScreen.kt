package com.sbx.notes.ui.notes

import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Button
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag

const val NOTES_SCREEN_TAG = "notes_screen"

@Composable
fun NotesScreen(onOpenHealth: () -> Unit, modifier: Modifier = Modifier) {
    Column(modifier = modifier.testTag(NOTES_SCREEN_TAG)) {
        Text("Notes")
        Button(onClick = onOpenHealth) { Text("Health") }
    }
}
