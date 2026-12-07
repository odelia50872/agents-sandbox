package com.sbx.notes.ui.navigation

import androidx.activity.ComponentActivity
import androidx.compose.ui.test.assertCountEquals
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.hasClickAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onAllNodesWithTag
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import com.sbx.notes.ui.health.HEALTH_SCREEN_TAG
import com.sbx.notes.ui.notes.NOTES_SCREEN_TAG
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

@RunWith(RobolectricTestRunner::class)
class AppNavigationTest {
    @get:Rule
    val rule = createAndroidComposeRule<ComponentActivity>()

    @Before
    fun setUp() {
        rule.setContent { AppNavigation() }
    }

    private fun openHealth() = rule.onNode(hasText("Health") and hasClickAction()).performClick()

    @Test
    fun notesIsShownFirst() {
        rule.onNodeWithTag(NOTES_SCREEN_TAG).assertIsDisplayed()
        rule.onNodeWithText("Notes").assertIsDisplayed()
        rule.onAllNodesWithTag(HEALTH_SCREEN_TAG).assertCountEquals(0)
    }

    @Test
    fun healthActionOnNotesShowsHealth() {
        openHealth()

        rule.onNodeWithTag(HEALTH_SCREEN_TAG).assertIsDisplayed()
        rule.onAllNodesWithTag(NOTES_SCREEN_TAG).assertCountEquals(0)
    }

    @Test
    fun notesActionOnHealthShowsNotesAgain() {
        openHealth()

        rule.onNode(hasText("Notes") and hasClickAction()).performClick()

        rule.onNodeWithTag(NOTES_SCREEN_TAG).assertIsDisplayed()
        rule.onAllNodesWithTag(HEALTH_SCREEN_TAG).assertCountEquals(0)
    }

    @Test
    fun systemBackOnHealthShowsNotesAgain() {
        openHealth()

        rule.waitForIdle()
        rule.mainClock.advanceTimeBy(1_000)
        rule.runOnUiThread { rule.activity.onBackPressedDispatcher.onBackPressed() }
        rule.waitUntil(5_000) { rule.onAllNodesWithTag(HEALTH_SCREEN_TAG).fetchSemanticsNodes().isEmpty() }

        rule.onNodeWithTag(NOTES_SCREEN_TAG).assertIsDisplayed()
        rule.onAllNodesWithTag(HEALTH_SCREEN_TAG).assertCountEquals(0)
    }
}
