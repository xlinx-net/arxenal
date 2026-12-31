package net.arxenal.a2ui

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.jsonObject

internal const val ARXENAL = "https://arxenal.net/a2ui/arxenal.catalog.json"
internal const val BASIC = "https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json"

internal fun json(text: String): JsonObject = Json.parseToJsonElement(text).jsonObject
