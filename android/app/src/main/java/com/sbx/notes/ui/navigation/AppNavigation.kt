package com.sbx.notes.ui.navigation

import androidx.compose.runtime.Composable
import androidx.lifecycle.viewmodel.navigation3.rememberViewModelStoreNavEntryDecorator
import androidx.navigation3.runtime.entryProvider
import androidx.navigation3.runtime.rememberNavBackStack
import androidx.navigation3.runtime.rememberSaveableStateHolderNavEntryDecorator
import androidx.navigation3.ui.NavDisplay
import com.sbx.notes.ui.health.HealthScreen
import com.sbx.notes.ui.notes.NotesScreen

@Composable
fun AppNavigation() {
    val backStack = rememberNavBackStack(Notes)
    NavDisplay(
        backStack = backStack,
        onBack = { backStack.removeLastOrNull() },
        entryDecorators = listOf(
            rememberSaveableStateHolderNavEntryDecorator(),
            rememberViewModelStoreNavEntryDecorator(),
        ),
        entryProvider = entryProvider {
            entry<Notes> { NotesScreen(onOpenHealth = { backStack.add(Health) }) }
            entry<Health> { HealthScreen(onOpenNotes = { backStack.removeLastOrNull() }) }
        },
    )
}
