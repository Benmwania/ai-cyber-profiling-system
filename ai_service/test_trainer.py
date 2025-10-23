import numpy as np
import joblib
import os
from django.conf import settings

def quick_train():
    """Quick training function to test the system"""
    try:
        print("Starting quick model training...")
        
        # Create models directory
        models_dir = os.path.join(settings.BASE_DIR, 'ai_service', 'models', 'trained_models')
        os.makedirs(models_dir, exist_ok=True)
        
        # Simple training data
        X = np.array([[0.1, 0.2], [0.3, 0.4], [0.5, 0.6], [0.7, 0.8]])
        y = np.array([0, 1, 1, 2])
        
        from sklearn.ensemble import RandomForestClassifier
        model = RandomForestClassifier(n_estimators=10, random_state=42)
        model.fit(X, y)
        
        # Save model
        model_path = os.path.join(models_dir, 'test_model.pkl')
        joblib.dump(model, model_path)
        
        print(f"Model saved successfully at: {model_path}")
        return True
        
    except Exception as e:
        print(f"Training failed: {e}")
        return False

if __name__ == "__main__":
    quick_train()