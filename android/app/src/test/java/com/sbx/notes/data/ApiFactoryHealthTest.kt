package com.sbx.notes.data

import com.sbx.notes.api.model.Health
import kotlinx.coroutines.test.runTest
import mockwebserver3.MockResponse
import mockwebserver3.MockWebServer
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Before
import org.junit.Test

class ApiFactoryHealthTest {
    private val server = MockWebServer()

    @Before
    fun start() = server.start()

    @After
    fun stop() = server.close()

    @Test
    fun getHealthSendsGetToHealthPathAndParsesStatusOk() = runTest {
        server.enqueue(
            MockResponse.Builder()
                .code(200)
                .addHeader("Content-Type", "application/json")
                .body("""{"status":"ok"}""")
                .build()
        )
        val api = ApiFactory.create(server.url("/api/v1/").toString())

        val response = api.getHealth()

        val request = server.takeRequest()
        assertEquals("GET", request.method)
        assertEquals("/api/v1/health", request.url.encodedPath)
        assertEquals(200, response.code())
        assertEquals(Health.Status.ok, response.body()!!.status)
    }
}
