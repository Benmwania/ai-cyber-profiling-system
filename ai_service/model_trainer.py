import numpy as np
import pandas as pd
import joblib
import logging
import os
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import StandardScaler
from django.conf import settings

logger = logging.getLogger(__name__)

class CriminalModelTrainer:
    """
    Train AI models for criminal profiling - Clean Version
    """
    
    def __init__(self):
        self.models_dir = os.path.join(settings.BASE_DIR, 'ai_service', 'models', 'trained_models')
        os.makedirs(self.models_dir, exist_ok=True)
        logger.info(f"Model directory: {self.models_dir}")
    
    def train_all_models(self):
        """Train all criminal profiling models"""
        try:
            print("🚀 Starting criminal profiling model training...")
            
            # Generate realistic training data
            training_data = self._generate_realistic_training_data()
            
            # Train behavioral pattern classifier
            success1 = self.train_behavioral_model(training_data)
            
            # Train threat level model
            success2 = self.train_threat_level_model(training_data)
            
            # Train skill assessment model
            success3 = self.train_skill_assessment_model(training_data)
            
            if success1 and success2 and success3:
                print("✅ All criminal profiling models trained successfully!")
                return True
            else:
                print("❌ Some models failed to train")
                return False
                
        except Exception as e:
            print(f"❌ Model training failed: {e}")
            logger.error(f"Model training failed: {e}")
            return False
    
    def train_behavioral_model(self, training_data):
        """Train model to classify criminal behavior patterns"""
        try:
            print("📊 Training behavioral model...")
            
            # Extract features and labels
            X = np.array([item['features'] for item in training_data])
            y = np.array([item['behavioral_pattern'] for item in training_data])
            
            print(f"📈 Training data shape: {X.shape}, Labels: {y.shape}")
            
            # Train model
            model = RandomForestClassifier(
                n_estimators=100, 
                random_state=42,
                max_depth=10,
                min_samples_split=5
            )
            model.fit(X, y)
            
            # Save model
            model_path = os.path.join(self.models_dir, 'behavioral_model.pkl')
            joblib.dump(model, model_path)
            
            # Test prediction
            test_pred = model.predict(X[:1])
            print(f"🎯 Behavioral model test prediction: {test_pred[0]}")
            
            print("✅ Behavioral model trained and saved")
            return True
            
        except Exception as e:
            print(f"❌ Behavioral model training failed: {e}")
            return False
    
    def train_threat_level_model(self, training_data):
        """Train model to assess threat levels"""
        try:
            print("⚠️ Training threat level model...")
            
            # Extract features and labels
            X = np.array([item['threat_features'] for item in training_data])
            y = np.array([item['threat_level'] for item in training_data])
            
            print(f"📈 Threat training data shape: {X.shape}")
            
            # Train model
            model = RandomForestClassifier(
                n_estimators=100,
                random_state=42
            )
            model.fit(X, y)
            
            # Save model
            model_path = os.path.join(self.models_dir, 'threat_level_model.pkl')
            joblib.dump(model, model_path)
            
            print("✅ Threat level model trained and saved")
            return True
            
        except Exception as e:
            print(f"❌ Threat level model training failed: {e}")
            return False
    
    def train_skill_assessment_model(self, training_data):
        """Train model to assess criminal skill level"""
        try:
            print("🎓 Training skill assessment model...")
            
            # Extract features and labels
            X = np.array([item['skill_features'] for item in training_data])
            y = np.array([item['skill_level'] for item in training_data])
            
            print(f"📈 Skill training data shape: {X.shape}")
            
            # Train model
            model = RandomForestClassifier(
                n_estimators=100,
                random_state=42
            )
            model.fit(X, y)
            
            # Save model
            model_path = os.path.join(self.models_dir, 'skill_assessment_model.pkl')
            joblib.dump(model, model_path)
            
            print("✅ Skill assessment model trained and saved")
            return True
            
        except Exception as e:
            print(f"❌ Skill assessment model training failed: {e}")
            return False
    
    def _generate_realistic_training_data(self):
        """Generate realistic training data with corporate espionage patterns"""
        print("📚 Generating enhanced training data...")
        
        training_data = []
        
        # Enhanced patterns including corporate espionage
        patterns = [
            # Pattern 0: Script Kiddies / Amateurs
            {
                'features': [0.1, 0.05, 0.2, 1, 0.3],
                'threat_features': [0.2, 0.1, 0.1, 2],
                'skill_features': [0.1, 0.05, 0.1, 1],
                'behavioral_pattern': 0,
                'threat_level': 1,
                'skill_level': 0
            },
            # Pattern 1: Corporate Espionage Professionals
            {
                'features': [0.8, 0.9, 0.7, 12, 0.8],
                'threat_features': [0.9, 0.8, 0.7, 15],
                'skill_features': [0.8, 0.9, 0.7, 7],
                'behavioral_pattern': 1,  # Professional
                'threat_level': 3,  # Critical
                'skill_level': 2  # Advanced
            },
            # Pattern 2: Cyber Criminals (Financial)
            {
                'features': [0.7, 0.6, 0.8, 8, 0.7],
                'threat_features': [0.8, 0.7, 0.6, 10],
                'skill_features': [0.7, 0.6, 0.5, 6],
                'behavioral_pattern': 1,
                'threat_level': 3,
                'skill_level': 2
            },
            # Pattern 3: State-sponsored APTs
            {
                'features': [0.9, 0.9, 0.95, 15, 0.9],
                'threat_features': [0.95, 0.9, 0.85, 20],
                'skill_features': [0.9, 0.85, 0.8, 8],
                'behavioral_pattern': 2,
                'threat_level': 3,
                'skill_level': 3
            },
            # Pattern 4: Hacktivists
            {
                'features': [0.4, 0.3, 0.5, 4, 0.5],
                'threat_features': [0.5, 0.4, 0.3, 5],
                'skill_features': [0.4, 0.3, 0.3, 3],
                'behavioral_pattern': 0,
                'threat_level': 2,
                'skill_level': 1
            }
        ]
        
        # Generate more corporate espionage samples
        for i in range(200):
            pattern_idx = i % len(patterns)
            base_pattern = patterns[pattern_idx].copy()
            
            # Add variations
            variation = np.random.normal(0, 0.08, len(base_pattern['features']))
            base_pattern['features'] = np.clip(
                np.array(base_pattern['features']) + variation, 0.05, 0.95
            ).tolist()
            
            # Add variation to threat features
            threat_variation = np.random.normal(0, 0.1, len(base_pattern['threat_features']))
            base_pattern['threat_features'] = np.clip(
                np.array(base_pattern['threat_features']) + threat_variation, 0.1, 1.0
            ).tolist()
            
            # Add variation to skill features
            skill_variation = np.random.normal(0, 0.08, len(base_pattern['skill_features']))
            base_pattern['skill_features'] = np.clip(
                np.array(base_pattern['skill_features']) + skill_variation, 0.1, 0.95
            ).tolist()
            
            training_data.append(base_pattern)
        
        print(f"✅ Generated {len(training_data)} enhanced training samples")
        return training_data
    
    def verify_models(self):
        """Verify that models are working correctly"""
        try:
            print("🔍 Verifying trained models...")
            
            models_to_check = [
                'behavioral_model.pkl',
                'threat_level_model.pkl', 
                'skill_assessment_model.pkl'
            ]
            
            all_loaded = True
            for model_name in models_to_check:
                model_path = os.path.join(self.models_dir, model_name)
                if os.path.exists(model_path):
                    try:
                        model = joblib.load(model_path)
                        # Test with sample data
                        test_features = [[0.5, 0.5, 0.5, 5, 0.5]]
                        prediction = model.predict(test_features)
                        print(f"✅ {model_name}: Loaded successfully, test prediction: {prediction[0]}")
                    except Exception as e:
                        print(f"❌ {model_name}: Load failed - {e}")
                        all_loaded = False
                else:
                    print(f"❌ {model_name}: File not found")
                    all_loaded = False
            
            return all_loaded
            
        except Exception as e:
            print(f"❌ Model verification failed: {e}")
            return False

# Global trainer instance
model_trainer = CriminalModelTrainer()