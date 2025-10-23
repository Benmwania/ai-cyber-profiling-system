"""
Quick model training script - Run this directly
"""
import os
import sys
import django
import numpy as np
import joblib
from sklearn.ensemble import RandomForestClassifier

# Setup Django
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'cyber_profiling_system.settings')
django.setup()

def quick_train():
    print("🚀 QUICK MODEL TRAINING STARTED...")
    
    # Create models directory
    models_dir = os.path.join(os.path.dirname(__file__), 'ai_service', 'models', 'trained_models')
    os.makedirs(models_dir, exist_ok=True)
    
    print(f"📁 Models will be saved to: {models_dir}")
    
    try:
        # Generate simple training data
        print("📊 Generating training data...")
        
        # Features: [tech_sophistication, opsec_level, persistence, ioc_count, temporal_risk]
        # Realistic data for different criminal types
        X = []
        y_behavior = []  # 0=amateur, 1=professional, 2=state_sponsored
        y_threat = []    # 0=low, 1=medium, 2=high, 3=critical
        y_skill = []     # 0=beginner, 1=intermediate, 2=advanced, 3=expert
        
        # Amateurs (50 samples)
        for i in range(50):
            X.append([np.random.uniform(0.1, 0.3), np.random.uniform(0.1, 0.3), 
                     np.random.uniform(0.1, 0.4), np.random.randint(1, 4), 
                     np.random.uniform(0.2, 0.4)])
            y_behavior.append(0)
            y_threat.append(np.random.choice([0, 1], p=[0.7, 0.3]))
            y_skill.append(0)
        
        # Professionals (80 samples)
        for i in range(80):
            X.append([np.random.uniform(0.4, 0.7), np.random.uniform(0.4, 0.7),
                     np.random.uniform(0.5, 0.8), np.random.randint(4, 10),
                     np.random.uniform(0.5, 0.8)])
            y_behavior.append(1)
            y_threat.append(np.random.choice([1, 2], p=[0.4, 0.6]))
            y_skill.append(np.random.choice([1, 2], p=[0.6, 0.4]))
        
        # State-sponsored (40 samples)
        for i in range(40):
            X.append([np.random.uniform(0.7, 0.95), np.random.uniform(0.7, 0.95),
                     np.random.uniform(0.8, 0.95), np.random.randint(10, 20),
                     np.random.uniform(0.8, 0.95)])
            y_behavior.append(2)
            y_threat.append(3)
            y_skill.append(3)
        
        X = np.array(X)
        y_behavior = np.array(y_behavior)
        y_threat = np.array(y_threat)
        y_skill = np.array(y_skill)
        
        print(f"📈 Training data: {X.shape} samples")
        
        # Train Behavioral Model
        print("🧠 Training behavioral model...")
        behavior_model = RandomForestClassifier(n_estimators=100, random_state=42)
        behavior_model.fit(X, y_behavior)
        joblib.dump(behavior_model, os.path.join(models_dir, 'behavioral_model.pkl'))
        
        # Train Threat Level Model
        print("⚠️ Training threat level model...")
        threat_model = RandomForestClassifier(n_estimators=100, random_state=42)
        threat_model.fit(X, y_threat)
        joblib.dump(threat_model, os.path.join(models_dir, 'threat_level_model.pkl'))
        
        # Train Skill Assessment Model
        print("🎓 Training skill assessment model...")
        skill_model = RandomForestClassifier(n_estimators=100, random_state=42)
        skill_model.fit(X, y_skill)
        joblib.dump(skill_model, os.path.join(models_dir, 'skill_assessment_model.pkl'))
        
        # Test the models
        test_sample = [[0.6, 0.5, 0.7, 6, 0.6]]  # Professional criminal
        behavior_pred = behavior_model.predict(test_sample)[0]
        threat_pred = threat_model.predict(test_sample)[0]
        skill_pred = skill_model.predict(test_sample)[0]
        
        behavior_labels = ['AMATEUR', 'PROFESSIONAL', 'STATE_SPONSORED']
        threat_labels = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']
        skill_labels = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT']
        
        print("\n🎯 MODEL TEST RESULTS:")
        print(f"Behavior Prediction: {behavior_labels[behavior_pred]}")
        print(f"Threat Level: {threat_labels[threat_pred]}")
        print(f"Skill Level: {skill_labels[skill_pred]}")
        
        print("\n✅ ALL MODELS TRAINED SUCCESSFULLY!")
        print(f"📁 Models saved in: {models_dir}")
        
        # List created files
        files = os.listdir(models_dir)
        print(f"📄 Created files: {files}")
        
        return True
        
    except Exception as e:
        print(f"❌ Training failed: {e}")
        import traceback
        traceback.print_exc()
        return False

if __name__ == "__main__":
    quick_train()