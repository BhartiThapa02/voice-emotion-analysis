from flask import Flask, render_template, request, jsonify
import os
import librosa
import numpy as np
from datetime import timedelta
import json
import tempfile
from werkzeug.utils import secure_filename

app = Flask(__name__)
app.config['MAX_CONTENT_LENGTH'] = 50 * 1024 * 1024  # 50MB max file size
app.config['UPLOAD_FOLDER'] = tempfile.gettempdir()

# Allowed audio extensions
ALLOWED_EXTENSIONS = {'wav'}

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def extract_audio_features(audio_path, sr=22050):
    """Extract audio features for emotion detection"""
    try:
        # Load audio file
        y, sr = librosa.load(audio_path, sr=sr, duration=None)
        
        # Calculate duration
        duration = librosa.get_duration(y=y, sr=sr)
        
        # Extract features in time windows (every 2 seconds)
        window_size = 2  # seconds
        hop_length = int(sr * window_size)
        frame_length = int(sr * window_size)
        
        emotions_data = []
        
        # Process audio in windows
        for i in range(0, len(y), hop_length):
            window = y[i:i+frame_length]
            if len(window) < frame_length:
                # Pad last window if needed
                window = np.pad(window, (0, frame_length - len(window)), mode='constant')
            
            # Calculate time position
            time_seconds = i / sr
            
            # Extract features for this window
            features = extract_window_features(window, sr)
            
            # Predict emotion (simplified model - using rule-based approach)
            emotion = predict_emotion(features)
            
            # Calculate confidence
            confidence = calculate_confidence(features, emotion)
            
            emotions_data.append({
                'time': time_seconds,
                'emotion': emotion,
                'confidence': confidence,
                'minute': int(time_seconds // 60),
                'second': int(time_seconds % 60)
            })
        
        return emotions_data, duration
    except Exception as e:
        print(f"Error processing audio: {str(e)}")
        raise

def extract_window_features(window, sr):
    """Extract features from an audio window"""
    features = {}
    
    # Zero crossing rate (indicates speech vs silence)
    features['zcr'] = np.mean(librosa.feature.zero_crossing_rate(window)[0])
    
    # Spectral centroid (brightness)
    if len(window) > 0:
        stft = librosa.stft(window)
        features['spectral_centroid'] = np.mean(librosa.feature.spectral_centroid(S=np.abs(stft), sr=sr)[0])
    else:
        features['spectral_centroid'] = 0
    
    # MFCC features (mel-frequency cepstral coefficients)
    mfccs = librosa.feature.mfcc(y=window, sr=sr, n_mfcc=13)
    features['mfcc_mean'] = np.mean(mfccs, axis=1).tolist()
    
    # Energy
    features['energy'] = np.sum(window ** 2) / len(window)
    
    # Pitch (fundamental frequency)
    pitches, magnitudes = librosa.piptrack(y=window, sr=sr)
    pitch_values = []
    for t in range(pitches.shape[1]):
        index = magnitudes[:, t].argmax()
        pitch = pitches[index, t]
        if pitch > 0:
            pitch_values.append(pitch)
    features['pitch'] = np.mean(pitch_values) if pitch_values else 0
    
    # Tempo/rhythm
    tempo, _ = librosa.beat.beat_track(y=window, sr=sr)
    features['tempo'] = tempo if not np.isnan(tempo) else 0
    
    return features

def predict_emotion(features):
    """Predict emotion based on audio features using rule-based approach"""
    # This is a simplified emotion detection model
    # In production, you'd use a trained ML model
    
    zcr = features['zcr']
    spectral_centroid = features['spectral_centroid']
    energy = features['energy']
    pitch = features['pitch']
    mfcc_mean = np.mean(features['mfcc_mean'])
    
    # Rule-based emotion classification
    # High energy + high pitch + high spectral centroid = Happy/Excited
    # Low energy + low pitch = Sad
    # High energy + medium pitch = Angry
    # Medium energy + medium pitch = Neutral
    # High ZCR = Fear/Anxious
    
    if zcr > 0.15:
        return 'Anxious'
    elif energy > 0.1 and pitch > 200 and spectral_centroid > 2000:
        return 'Happy'
    elif energy > 0.08 and 150 < pitch < 250:
        return 'Angry'
    elif energy < 0.03 and pitch < 150:
        return 'Sad'
    elif 0.05 < energy < 0.08 and 150 < pitch < 200:
        return 'Neutral'
    elif energy < 0.05:
        return 'Calm'
    else:
        return 'Neutral'

def calculate_confidence(features, emotion):
    """Calculate confidence score for emotion prediction"""
    # Simplified confidence calculation
    # In production, use model probabilities
    base_confidence = 0.7
    
    # Adjust based on feature clarity
    energy = features['energy']
    if energy > 0.05:
        base_confidence += 0.1
    if features['zcr'] < 0.2:
        base_confidence += 0.1
    
    return min(0.95, max(0.5, base_confidence))

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/upload', methods=['POST'])
def upload_file():
    if 'audio' not in request.files:
        return jsonify({'error': 'No audio file provided'}), 400
    
    file = request.files['audio']
    
    if file.filename == '':
        return jsonify({'error': 'No file selected'}), 400
    
    if file and allowed_file(file.filename):
        try:
            # Save uploaded file temporarily
            filename = secure_filename(file.filename)
            filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
            file.save(filepath)
            
            # Process audio and extract emotions
            emotions_data, duration = extract_audio_features(filepath)
            
            # Clean up temporary file
            os.remove(filepath)
            
            # Prepare response
            response = {
                'success': True,
                'duration': duration,
                'emotions': emotions_data,
                'total_samples': len(emotions_data)
            }
            
            return jsonify(response)
            
        except Exception as e:
            return jsonify({'error': f'Error processing audio: {str(e)}'}), 500
    
    return jsonify({'error': 'Invalid file type. Please upload WAV files.'}), 400

if __name__ == '__main__':
    app.run(
        host='0.0.0.0',
        port=5000
    )


