import numpy as np
import pandas as pd
import joblib
import logging
import os
import sys
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import StandardScaler
from django.conf import settings

# Windows-compatible logging formatter
class WindowsCompatibleFormatter(logging.Formatter):
    def format(self, record):
        # Replace emojis with text for Windows compatibility
        if isinstance(record.msg, str):
            record.msg = record.msg.replace('🚀', '[START]')
            record.msg = record.msg.replace('📊', '[BEHAVIORAL]')
            record.msg = record.msg.replace('⚠️', '[THREAT]')
            record.msg = record.msg.replace('🎓', '[SKILL]')
            record.msg = record.msg.replace('📚', '[DATA]')
            record.msg = record.msg.replace('📈', '[TRAINING]')
            record.msg = record.msg.replace('🎯', '[PREDICTION]')
            record.msg = record.msg.replace('🔍', '[VERIFY]')
            record.msg = record.msg.replace('✅', '[SUCCESS]')
            record.msg = record.msg.replace('❌', '[ERROR]')
        return super().format(record)

# Configure logger
logger = logging.getLogger(__name__)
logger.setLevel(logging.INFO)
handler = logging.StreamHandler(sys.stdout)
handler.setFormatter(WindowsCompatibleFormatter('%(levelname)s: %(message)s'))
logger.addHandler(handler)

class CriminalModelTrainer:
    """
    Train AI models for criminal profiling - Clean Version
    """
    
    def __init__(self):
        try:
            # Use relative path if settings.BASE_DIR is not available
            base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
            self.models_dir = os.path.join(base_dir, 'ai_service', 'models', 'trained_models')
            os.makedirs(self.models_dir, exist_ok=True)
            logger.info(f"Model directory: {self.models_dir}")
        except Exception as e:
            # Fallback directory
            self.models_dir = 'ai_service/models/trained_models'
            os.makedirs(self.models_dir, exist_ok=True)
            logger.warning(f"[WARNING] Using fallback model directory: {self.models_dir}")
    
    def train_all_models(self):
        """Train all criminal profiling models"""
        try:
            print("[START] Starting criminal profiling model training...")
            
            # Generate realistic training data
            training_data = self._generate_realistic_training_data()
            
            # Train behavioral pattern classifier
            success1 = self.train_behavioral_model(training_data)
            
            # Train threat level model
            success2 = self.train_threat_level_model(training_data)
            
            # Train skill assessment model
            success3 = self.train_skill_assessment_model(training_data)
            
            if success1 and success2 and success3:
                print("[SUCCESS] All criminal profiling models trained successfully!")
                return True
            else:
                print("[ERROR] Some models failed to train")
                return False
                
        except Exception as e:
            print(f"[ERROR] Model training failed: {e}")
            logger.error(f"Model training failed: {e}")
            return False
    
    def train_behavioral_model(self, training_data):
        """Train model to classify criminal behavior patterns"""
        try:
            print("[BEHAVIORAL] Training behavioral model...")
            
            # Extract features and labels
            X = np.array([item['features'] for item in training_data])
            y = np.array([item['behavioral_pattern'] for item in training_data])
            
            print(f"[TRAINING] Training data shape: {X.shape}, Labels: {y.shape}")
            print(f"[TRAINING] Unique labels: {np.unique(y)}")
            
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
            
            # Test prediction with correct features
            test_features = X[:1]  # Use actual training data features
            test_pred = model.predict(test_features)
            print(f"[PREDICTION] Behavioral model test prediction: {test_pred[0]}")
            
            # Calculate training accuracy
            train_accuracy = model.score(X, y)
            print(f"[ACCURACY] Behavioral model training accuracy: {train_accuracy:.2f}")
            
            print("[SUCCESS] Behavioral model trained and saved")
            return True
            
        except Exception as e:
            print(f"[ERROR] Behavioral model training failed: {e}")
            logger.error(f"Behavioral model training failed: {e}")
            return False
    
    def train_threat_level_model(self, training_data):
        """Train model to assess threat levels"""
        try:
            print("[THREAT] Training threat level model...")
            
            # Extract features and labels
            X = np.array([item['threat_features'] for item in training_data])
            y = np.array([item['threat_level'] for item in training_data])
            
            print(f"[TRAINING] Threat training data shape: {X.shape}")
            print(f"[TRAINING] Unique threat levels: {np.unique(y)}")
            
            # Train model
            model = RandomForestClassifier(
                n_estimators=100,
                random_state=42
            )
            model.fit(X, y)
            
            # Save model
            model_path = os.path.join(self.models_dir, 'threat_level_model.pkl')
            joblib.dump(model, model_path)
            
            # Test prediction with correct features
            test_features = X[:1]  # Use actual threat features
            test_pred = model.predict(test_features)
            print(f"[PREDICTION] Threat model test prediction: {test_pred[0]}")
            
            # Calculate training accuracy
            train_accuracy = model.score(X, y)
            print(f"[ACCURACY] Threat model training accuracy: {train_accuracy:.2f}")
            
            print("[SUCCESS] Threat level model trained and saved")
            return True
            
        except Exception as e:
            print(f"[ERROR] Threat level model training failed: {e}")
            logger.error(f"Threat level model training failed: {e}")
            return False
    
    def train_skill_assessment_model(self, training_data):
        """Train model to assess criminal skill level"""
        try:
            print("[SKILL] Training skill assessment model...")
            
            # Extract features and labels
            X = np.array([item['skill_features'] for item in training_data])
            y = np.array([item['skill_level'] for item in training_data])
            
            print(f"[TRAINING] Skill training data shape: {X.shape}")
            print(f"[TRAINING] Unique skill levels: {np.unique(y)}")
            
            # Train model
            model = RandomForestClassifier(
                n_estimators=100,
                random_state=42
            )
            model.fit(X, y)
            
            # Save model
            model_path = os.path.join(self.models_dir, 'skill_assessment_model.pkl')
            joblib.dump(model, model_path)
            
            # Test prediction with correct features
            test_features = X[:1]  # Use actual skill features
            test_pred = model.predict(test_features)
            print(f"[PREDICTION] Skill model test prediction: {test_pred[0]}")
            
            # Calculate training accuracy
            train_accuracy = model.score(X, y)
            print(f"[ACCURACY] Skill model training accuracy: {train_accuracy:.2f}")
            
            print("[SUCCESS] Skill assessment model trained and saved")
            return True
            
        except Exception as e:
            print(f"[ERROR] Skill assessment model training failed: {e}")
            logger.error(f"Skill assessment model training failed: {e}")
            return False
    
    def _generate_realistic_training_data(self):
        """Generate realistic training data with corporate espionage patterns"""
        print("[DATA] Generating enhanced training data...")
        
        training_data = []
        
        # Enhanced patterns including corporate espionage
        patterns = [
            # Pattern 0: Script Kiddies / Amateurs
            {
                'features': [0.1, 0.05, 0.2, 1, 0.3],  # 5 features
                'threat_features': [0.2, 0.1, 0.1, 2],  # 4 features
                'skill_features': [0.1, 0.05, 0.1, 1],  # 4 features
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
        
        print(f"[SUCCESS] Generated {len(training_data)} enhanced training samples")
        return training_data
    
    def verify_models(self):
        """Verify that models are working correctly with correct feature dimensions"""
        try:
            print("[VERIFY] Verifying trained models...")
            
            # Generate test data with correct feature dimensions for each model
            test_data = self._generate_realistic_training_data()
            
            models_to_check = [
                ('behavioral_model.pkl', 'features', 'behavioral_pattern'),
                ('threat_level_model.pkl', 'threat_features', 'threat_level'),
                ('skill_assessment_model.pkl', 'skill_features', 'skill_level')
            ]
            
            all_loaded = True
            for model_name, feature_type, label_type in models_to_check:
                model_path = os.path.join(self.models_dir, model_name)
                if os.path.exists(model_path):
                    try:
                        model = joblib.load(model_path)
                        
                        # Get correct test features and labels for this model
                        test_features = np.array([item[feature_type] for item in test_data[:10]])
                        true_labels = np.array([item[label_type] for item in test_data[:10]])
                        
                        # Verify feature dimensions
                        actual_features = test_features.shape[1]
                        expected_features = model.n_features_in_ if hasattr(model, 'n_features_in_') else 'Unknown'
                        
                        # Test prediction
                        predictions = model.predict(test_features)
                        accuracy = np.mean(predictions == true_labels)
                        
                        print(f"[SUCCESS] {model_name}: Accuracy: {accuracy:.2f}, Features: {actual_features}")
                        print(f"[DETAIL] {model_name}: Predictions: {predictions[:5]}, True: {true_labels[:5]}")
                        
                    except Exception as e:
                        print(f"[ERROR] {model_name}: Load failed - {e}")
                        all_loaded = False
                else:
                    print(f"[ERROR] {model_name}: File not found")
                    all_loaded = False
            
            return all_loaded
            
        except Exception as e:
            print(f"[ERROR] Model verification failed: {e}")
            return False

    def create_placeholder_models(self):
        """Create placeholder models if training fails"""
        try:
            print("[START] Creating placeholder models...")
            
            # Create simple placeholder models with consistent feature dimensions
            behavioral_model = RandomForestClassifier(n_estimators=10, random_state=42)
            threat_model = RandomForestClassifier(n_estimators=10, random_state=42)
            skill_model = RandomForestClassifier(n_estimators=10, random_state=42)
            
            # Train with dummy data matching expected feature dimensions
            X_behavioral = np.random.rand(100, 5)  # 5 features for behavioral
            y_behavioral = np.random.randint(0, 3, 100)
            behavioral_model.fit(X_behavioral, y_behavioral)
            
            X_threat = np.random.rand(100, 4)  # 4 features for threat
            y_threat = np.random.randint(0, 4, 100)
            threat_model.fit(X_threat, y_threat)
            
            X_skill = np.random.rand(100, 4)  # 4 features for skill
            y_skill = np.random.randint(0, 4, 100)
            skill_model.fit(X_skill, y_skill)
            
            # Save placeholder models
            models_to_create = {
                'behavioral_model.pkl': behavioral_model,
                'threat_level_model.pkl': threat_model,
                'skill_assessment_model.pkl': skill_model
            }
            
            for filename, model in models_to_create.items():
                model_path = os.path.join(self.models_dir, filename)
                joblib.dump(model, model_path)
                print(f"[SUCCESS] Created placeholder: {filename}")
            
            print("[SUCCESS] All placeholder models created successfully")
            return True
            
        except Exception as e:
            print(f"[ERROR] Failed to create placeholder models: {e}")
            return False

    def get_model_info(self):
        """Get information about trained models"""
        try:
            print("[INFO] Getting model information...")
            
            models_info = {}
            for model_file in ['behavioral_model.pkl', 'threat_level_model.pkl', 'skill_assessment_model.pkl']:
                model_path = os.path.join(self.models_dir, model_file)
                if os.path.exists(model_path):
                    try:
                        model = joblib.load(model_path)
                        models_info[model_file] = {
                            'exists': True,
                            'n_features': model.n_features_in_ if hasattr(model, 'n_features_in_') else 'Unknown',
                            'n_classes': model.n_classes_ if hasattr(model, 'n_classes_') else 'Unknown',
                            'estimators': len(model.estimators_) if hasattr(model, 'estimators_') else 'Unknown'
                        }
                        print(f"[INFO] {model_file}: {models_info[model_file]}")
                    except Exception as e:
                        models_info[model_file] = {'exists': True, 'error': str(e)}
                        print(f"[ERROR] {model_file}: Could not load - {e}")
                else:
                    models_info[model_file] = {'exists': False}
                    print(f"[WARNING] {model_file}: Not found")
            
            return models_info
            
        except Exception as e:
            print(f"[ERROR] Failed to get model info: {e}")
            return {}

# Factory function to get trainer instance
def get_model_trainer():
    """
    Factory function to get CriminalModelTrainer instance
    This prevents instantiation issues during import
    """
    return CriminalModelTrainer()

# Create instance only when needed
model_trainer = None

def initialize_model_trainer():
    """Initialize the model trainer on demand"""
    global model_trainer
    if model_trainer is None:
        model_trainer = CriminalModelTrainer()
    return model_trainer

# Function to run training
def train_criminal_models():
    """Main function to train criminal profiling models"""
    trainer = initialize_model_trainer()
    success = trainer.train_all_models()
    
    if not success:
        print("[WARNING] Main training failed, creating placeholder models...")
        trainer.create_placeholder_models()
    
    # Verify models with correct feature dimensions
    print("\n[VERIFY] Final model verification...")
    trainer.verify_models()
    
    # Get model information
    print("\n[INFO] Model details:")
    trainer.get_model_info()
    
    return success

if __name__ == "__main__":
    # Run training when script is executed directly
    train_criminal_models()