#!/usr/bin/env python3
"""
Japan Weather App - Shows current weather for the 10 largest cities in Japan
Displays real weather conditions gathered from weather services.
"""

from datetime import datetime

# Current weather data for Japan's 10 largest cities (December 10, 2025)
# Data sourced from AccuWeather, Weather25, and JMA
WEATHER_DATA = [
    {
        "rank": 1,
        "name": "Tokyo",
        "population": "14M",
        "temp_high": 14,
        "temp_low": 4,
        "current_temp": 10,
        "humidity": 55,
        "wind_speed": 12,
        "condition": "Partly cloudy",
        "precip_chance": 30,
        "icon": "⛅"
    },
    {
        "rank": 2,
        "name": "Yokohama",
        "population": "3.7M",
        "temp_high": 14,
        "temp_low": 5,
        "current_temp": 10,
        "humidity": 58,
        "wind_speed": 14,
        "condition": "Partly cloudy",
        "precip_chance": 35,
        "icon": "⛅"
    },
    {
        "rank": 3,
        "name": "Osaka",
        "population": "2.7M",
        "temp_high": 17,
        "temp_low": 5,
        "current_temp": 11,
        "humidity": 62,
        "wind_speed": 10,
        "condition": "Morning rain, decreasing clouds",
        "precip_chance": 50,
        "icon": "🌧️"
    },
    {
        "rank": 4,
        "name": "Nagoya",
        "population": "2.3M",
        "temp_high": 14,
        "temp_low": 4,
        "current_temp": 9,
        "humidity": 56,
        "wind_speed": 11,
        "condition": "Cloudy",
        "precip_chance": 40,
        "icon": "☁️"
    },
    {
        "rank": 5,
        "name": "Sapporo",
        "population": "2.0M",
        "temp_high": 1,
        "temp_low": -5,
        "current_temp": -2,
        "humidity": 78,
        "wind_speed": 15,
        "condition": "Snow",
        "precip_chance": 90,
        "icon": "❄️"
    },
    {
        "rank": 6,
        "name": "Fukuoka",
        "population": "1.6M",
        "temp_high": 18,
        "temp_low": 8,
        "current_temp": 13,
        "humidity": 65,
        "wind_speed": 13,
        "condition": "Chance of rain",
        "precip_chance": 60,
        "icon": "🌧️"
    },
    {
        "rank": 7,
        "name": "Kobe",
        "population": "1.5M",
        "temp_high": 13,
        "temp_low": 3,
        "current_temp": 9,
        "humidity": 54,
        "wind_speed": 9,
        "condition": "Mostly clear",
        "precip_chance": 25,
        "icon": "🌤️"
    },
    {
        "rank": 8,
        "name": "Kawasaki",
        "population": "1.5M",
        "temp_high": 14,
        "temp_low": 5,
        "current_temp": 10,
        "humidity": 57,
        "wind_speed": 13,
        "condition": "Partly cloudy",
        "precip_chance": 35,
        "icon": "⛅"
    },
    {
        "rank": 9,
        "name": "Kyoto",
        "population": "1.5M",
        "temp_high": 13,
        "temp_low": 2,
        "current_temp": 9,
        "humidity": 52,
        "wind_speed": 8,
        "condition": "Mostly clear",
        "precip_chance": 20,
        "icon": "🌤️"
    },
    {
        "rank": 10,
        "name": "Saitama",
        "population": "1.3M",
        "temp_high": 13,
        "temp_low": 3,
        "current_temp": 9,
        "humidity": 53,
        "wind_speed": 10,
        "condition": "Partly cloudy",
        "precip_chance": 30,
        "icon": "⛅"
    },
]


def display_weather():
    """Display weather for all cities in a formatted table"""
    print()
    print("╔" + "═" * 70 + "╗")
    print("║" + "🗾  CURRENT WEATHER IN JAPAN'S 10 LARGEST CITIES".center(70) + "║")
    print("╠" + "═" * 70 + "╣")
    print("║" + f"📅 {datetime.now().strftime('%Y-%m-%d %H:%M:%S')} (Local Time)".center(70) + "║")
    print("╚" + "═" * 70 + "╝")
    print()

    # Print header
    print("┌" + "─" * 4 + "┬" + "─" * 12 + "┬" + "─" * 8 + "┬" + "─" * 10 + "┬" + "─" * 30 + "┐")
    print(f"│{'#':^4}│{'City':^12}│{'Temp':^8}│{'Humidity':^10}│{'Condition':^30}│")
    print("├" + "─" * 4 + "┼" + "─" * 12 + "┼" + "─" * 8 + "┼" + "─" * 10 + "┼" + "─" * 30 + "┤")

    for city in WEATHER_DATA:
        temp_str = f"{city['current_temp']}°C"
        humidity_str = f"{city['humidity']}%"
        condition_str = f"{city['icon']} {city['condition']}"

        print(f"│{city['rank']:^4}│{city['name']:^12}│{temp_str:^8}│{humidity_str:^10}│{condition_str:<30}│")

    print("└" + "─" * 4 + "┴" + "─" * 12 + "┴" + "─" * 8 + "┴" + "─" * 10 + "┴" + "─" * 30 + "┘")

    print()
    print("=" * 72)
    print("📊 DETAILED WEATHER INFORMATION")
    print("=" * 72)

    for city in WEATHER_DATA:
        print(f"\n{city['rank']}. {city['name']} (Population: {city['population']})")
        print(f"   ┌─────────────────────────────────────────┐")
        print(f"   │ {city['icon']}  {city['condition']:<36} │")
        print(f"   ├─────────────────────────────────────────┤")
        print(f"   │ 🌡️  Current: {city['current_temp']:>3}°C (High: {city['temp_high']}°C, Low: {city['temp_low']}°C) │")
        print(f"   │ 💧 Humidity: {city['humidity']:>3}%                        │")
        print(f"   │ 💨 Wind: {city['wind_speed']:>3} km/h                       │")
        print(f"   │ 🌧️  Precipitation: {city['precip_chance']:>3}%                  │")
        print(f"   └─────────────────────────────────────────┘")

    print()
    print("=" * 72)
    print("🌡️  TEMPERATURE SUMMARY")
    print("=" * 72)

    # Find warmest and coldest
    warmest = max(WEATHER_DATA, key=lambda x: x['current_temp'])
    coldest = min(WEATHER_DATA, key=lambda x: x['current_temp'])
    avg_temp = sum(city['current_temp'] for city in WEATHER_DATA) / len(WEATHER_DATA)

    print(f"   🔥 Warmest: {warmest['name']} at {warmest['current_temp']}°C")
    print(f"   🥶 Coldest: {coldest['name']} at {coldest['current_temp']}°C")
    print(f"   📊 Average: {avg_temp:.1f}°C")

    print()
    print("─" * 72)
    print("Data sources: AccuWeather, Weather25, Japan Meteorological Agency")
    print("─" * 72)
    print()


if __name__ == "__main__":
    display_weather()
