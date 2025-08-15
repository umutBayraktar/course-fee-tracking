#!/bin/bash

echo "🚀 Kurs Aidat Yönetimi APK Build Script"
echo "======================================="

# Check if EAS CLI is installed
if ! command -v eas &> /dev/null; then
    echo "❌ EAS CLI not found. Installing..."
    npm install -g @expo/eas-cli
fi

echo "📱 Current EAS version:"
eas --version

echo ""
echo "🔑 Please login to your Expo account:"
eas login

echo ""
echo "🛠️  Initializing EAS project (if not already done):"
eas init --non-interactive 2>/dev/null || echo "✅ Project already initialized"

echo ""
echo "🏗️  Starting APK build..."
echo "This will take about 10-15 minutes."
echo "You can monitor the build at: https://expo.dev"

eas build --platform android --profile preview --non-interactive

echo ""
echo "✅ Build process started!"
echo "📲 You can download your APK from: https://expo.dev"
echo "🔗 Check your project dashboard for build status and download link."
