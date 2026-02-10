# Voice Emotion Analysis Dashboard

A Flask-based web application that analyzes voice/speech audio files and provides a comprehensive emotion sentiment dashboard with real-time emotion tracking.

## Features

- 🎤 **Audio Upload**: Supports WAV, MP3, M4A, FLAC, and OGG formats
- 📊 **Real-time Emotion Analysis**: Analyzes emotions at 2-second intervals
- 📈 **Interactive Dashboard**: 
  - Timeline chart showing emotion changes over time
  - Emotion distribution pie chart
  - Detailed timeline with minute:second timestamps
- 🎯 **Emotion Detection**: Identifies 6 emotions:
  - Happy
  - Sad
  - Angry
  - Neutral
  - Calm
  - Anxious
- ⏱️ **Timestamp Tracking**: Pinpoints exact minute and second when emotions change

## Installation

1. Clone or download this repository

2. Install dependencies:
```bash
pip install -r requirements.txt
```

## Running Locally

```bash
python app.py
```

The application will be available at `http://localhost:5000`

## Deployment

### Deploy on Render

1. Create a new account on [Render](https://render.com)
2. Create a new Web Service
3. Connect your GitHub repository
4. Use these settings:
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `gunicorn app:app`
5. Add `gunicorn` to requirements.txt:
   ```
   gunicorn==21.2.0
   ```

### Deploy on Vercel

1. Install Vercel CLI: `npm i -g vercel`
2. Create `vercel.json`:
```json
{
  "version": 2,
  "builds": [
    {
      "src": "app.py",
      "use": "@vercel/python"
    }
  ],
  "routes": [
    {
      "src": "/(.*)",
      "dest": "app.py"
    }
  ]
}
```
3. Run `vercel` in the project directory

### Deploy on Streamlit (Alternative)

If you prefer Streamlit, you can convert this to a Streamlit app. However, the current implementation uses Flask for better file upload handling.

## Usage

1. Open the application in your browser
2. Click "Choose Audio File" and select an audio file
3. Click "Analyze Audio"
4. View the dashboard with:
   - Total duration and analysis statistics
   - Emotion timeline chart
   - Emotion distribution
   - Detailed timeline showing emotion changes with timestamps

## Technical Details

- **Backend**: Flask (Python)
- **Audio Processing**: Librosa
- **Frontend**: HTML, CSS, JavaScript with Chart.js
- **Emotion Detection**: Feature-based analysis using:
  - Zero Crossing Rate
  - Spectral Centroid
  - MFCC (Mel-frequency Cepstral Coefficients)
  - Energy
  - Pitch
  - Tempo

## Notes

- Maximum file size: 50MB
- Analysis window: 2 seconds
- The emotion detection uses a rule-based approach. For production, consider using a trained machine learning model.

## License

MIT License

