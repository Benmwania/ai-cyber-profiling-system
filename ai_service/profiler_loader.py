import importlib.util
import os

# Load profiler directly without normal import
spec = importlib.util.spec_from_file_location('profiler', os.path.join(os.path.dirname(__file__), 'profiler.py'))
profiler_module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(profiler_module)

# Make it available
criminal_profiler = profiler_module.criminal_profiler