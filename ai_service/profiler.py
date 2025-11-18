import pandas as pd
import joblib
from sklearn.ensemble import RandomForestClassifier
import numpy as np
from typing import Dict, List, Any
import re
from datetime import datetime
import logging
import os
import sys

# Windows-compatible logging formatter
class WindowsCompatibleFormatter(logging.Formatter):
    def format(self, record):
        # Replace emojis with text for Windows compatibility
        if isinstance(record.msg, str):
            record.msg = record.msg.replace('❌', '[ERROR]')
            record.msg = record.msg.replace('⚠️', '[WARNING]')
            record.msg = record.msg.replace('✅', '[SUCCESS]')
        return super().format(record)

# Configure logger
logger = logging.getLogger(__name__)
logger.setLevel(logging.INFO)
handler = logging.StreamHandler(sys.stdout)
handler.setFormatter(WindowsCompatibleFormatter('%(levelname)s: %(message)s'))
logger.addHandler(handler)

class EnhancedCriminalProfiler:
    def __init__(self):
        # Initialize with models not loaded
        self.behavioral_model = None
        self.skill_model = None
        self.threat_model = None
        self.models_loaded = False
        
        # Try to load models
        self.load_models()
    
    def load_models(self):
        """Load pre-trained models with correct paths and error handling"""
        try:
            # Get the base directory path
            base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
            
            # CORRECTED model paths - point to the actual trained models
            model_paths = [
                # Your actual trained model paths
                'ai_service/models/trained_models/behavioral_model.pkl',
                'ai_service/models/trained_models/threat_level_model.pkl', 
                'ai_service/models/trained_models/skill_assessment_model.pkl',
                # Fallback paths
                'models/trained_models/behavioral_model.pkl',
                'models/trained_models/threat_level_model.pkl',
                'models/trained_models/skill_assessment_model.pkl'
            ]
            
            # Try to load behavioral model
            behavioral_loaded = False
            for model_path in model_paths:
                full_path = os.path.join(base_dir, model_path)
                if os.path.exists(full_path) and 'behavioral' in model_path:
                    self.behavioral_model = joblib.load(full_path)
                    logger.info(f"[SUCCESS] Behavioral model loaded from: {full_path}")
                    behavioral_loaded = True
                    break
            if not behavioral_loaded:
                logger.warning("[ERROR] Behavioral model not found in any path")
            
            # Try to load threat model
            threat_loaded = False
            for model_path in model_paths:
                full_path = os.path.join(base_dir, model_path)
                if os.path.exists(full_path) and 'threat' in model_path:
                    self.threat_model = joblib.load(full_path)
                    logger.info(f"[SUCCESS] Threat model loaded from: {full_path}")
                    threat_loaded = True
                    break
            if not threat_loaded:
                logger.warning("[ERROR] Threat model not found in any path")
            
            # Try to load skill model
            skill_loaded = False
            for model_path in model_paths:
                full_path = os.path.join(base_dir, model_path)
                if os.path.exists(full_path) and 'skill' in model_path:
                    self.skill_model = joblib.load(full_path)
                    logger.info(f"[SUCCESS] Skill model loaded from: {full_path}")
                    skill_loaded = True
                    break
            if not skill_loaded:
                logger.warning("[ERROR] Skill model not found in any path")
            
            # Check if any models were loaded
            if self.behavioral_model is not None or self.threat_model is not None or self.skill_model is not None:
                self.models_loaded = True
                logger.info("[SUCCESS] Some AI models loaded successfully")
            else:
                logger.warning("[WARNING] No ML models found - using rule-based analysis only")
                self.models_loaded = False
                
        except Exception as e:
            logger.warning(f"[WARNING] Model loading failed: {e}. Using fallback analysis.")
            self.models_loaded = False
    
    def analyze_evidence(self, evidence_data: List[Dict]) -> Dict[str, Any]:
        """Enhanced evidence analysis with professional profiling elements"""
        
        # PHASE 1: Core Analysis
        analysis = {
            'threat_level': self.assess_threat_level(evidence_data),
            'skill_level': self.assess_skill_level(evidence_data),
            'attack_patterns': self.extract_attack_patterns(evidence_data),
            'infrastructure': self.analyze_infrastructure(evidence_data),
            'operational_patterns': self.analyze_operational_patterns(evidence_data),
            'geographic_intel': self.analyze_geographic_data(evidence_data),
            'iocs': self.extract_iocs(evidence_data),
            'confidence_score': self.calculate_confidence(evidence_data),
            'behavioral_analysis': self.generate_behavioral_analysis(evidence_data),
            'motivations': self.infer_motivations(evidence_data),
            'primary_techniques': self.extract_primary_techniques(evidence_data),
            'relationships': self.analyze_relationships(evidence_data),
            'predictions': self.generate_predictions({}, evidence_data)  # Empty dict for now
        }
        
        # Generate comprehensive summary
        analysis['ai_generated_summary'] = self.generate_summary(analysis)
        analysis['ai_model_version'] = 'enhanced_profiler_v2.1'
        analysis['models_loaded'] = self.models_loaded
        analysis['analysis_timestamp'] = datetime.now().isoformat()
        
        return analysis
    
    def assess_skill_level(self, evidence_data: List[Dict]) -> str:
        """Determine attacker skill level with enhanced analysis"""
        skill_indicators = {
            'tool_sophistication': 0,
            'evasion_techniques': 0,
            'infrastructure_complexity': 0,
            'operational_security': 0,
            'persistence_mechanisms': 0,
            'lateral_movement': 0
        }
        
        for evidence in evidence_data:
            evidence_type = evidence.get('type', '')
            description = evidence.get('description', '').lower()
            name = evidence.get('name', '').lower()
            
            # Analyze tool sophistication
            if any(word in description for word in ['custom', 'bespoke', 'developed', 'proprietary']):
                skill_indicators['tool_sophistication'] += 3
            elif any(word in description for word in ['cobalt strike', 'metasploit', 'empire', 'c2 framework']):
                skill_indicators['tool_sophistication'] += 2
            elif any(word in description for word in ['offensive', 'commercial', 'licensed']):
                skill_indicators['tool_sophistication'] += 1
            
            # Analyze evasion techniques
            if any(word in description for word in ['obfuscated', 'encrypted', 'packed', 'polymorphic']):
                skill_indicators['evasion_techniques'] += 2
            elif any(word in description for word in ['bypass', 'evade', 'disable', 'amsi']):
                skill_indicators['evasion_techniques'] += 1
            
            # Analyze infrastructure complexity
            if any(word in description for word in ['cdn', 'bulletproof', 'compromised', 'fast flux']):
                skill_indicators['infrastructure_complexity'] += 2
            elif any(word in description for word in ['vps', 'cloud', 'multiple domains']):
                skill_indicators['infrastructure_complexity'] += 1
            
            # Analyze operational security
            if any(word in description for word in ['tor', 'vpn', 'proxy chain', 'encrypted comms']):
                skill_indicators['operational_security'] += 2
            elif any(word in description for word in ['proxy', 'anonymizer', 'privacy']):
                skill_indicators['operational_security'] += 1
            
            # Analyze persistence mechanisms
            if any(word in description for word in ['scheduled task', 'service', 'registry', 'startup']):
                skill_indicators['persistence_mechanisms'] += 1
            
            # Analyze lateral movement
            if any(word in description for word in ['lateral', 'psexec', 'wmi', 'smb']):
                skill_indicators['lateral_movement'] += 1
        
        total_score = sum(skill_indicators.values())
        
        if total_score >= 10:
            return "EXPERT"
        elif total_score >= 7:
            return "ADVANCED"
        elif total_score >= 4:
            return "INTERMEDIATE"
        else:
            return "NOVICE"
    
    def extract_attack_patterns(self, evidence_data: List[Dict]) -> List[str]:
        """Map evidence to MITRE ATT&CK patterns with enhanced detection"""
        mitre_patterns = []
        
        # Enhanced MITRE ATT&CK Technique Mapping
        technique_mapping = {
            'network_logs': ['T1043', 'T1071', 'T1090', 'T1568'],  # Common network techniques
            'malware_sample': ['T1059', 'T1064', 'T1140', 'T1027'],  # Execution, obfuscation
            'email_headers': ['T1566', 'T1598', 'T1585', 'T1586'],  # Phishing, reconnaissance
            'browser_history': ['T1608', 'T1056', 'T1119', 'T1217'],  # Resource development, credential harvesting
            'memory_dump': ['T1003', 'T1055', 'T1547', 'T1134'],  # OS credential dumping, process injection
            'social_media': ['T1589', 'T1593', 'T1592', 'T1591'],  # Gather victim info
            'disk_image': ['T1005', 'T1039', 'T1025', 'T1074'],  # Data from local system
            'transaction_logs': ['T1530', 'T1489', 'T1496', 'T1497']  # Data from cloud storage
        }
        
        for evidence in evidence_data:
            evidence_type = evidence.get('type', '').lower().replace('_', ' ')
            description = evidence.get('description', '').lower()
            name = evidence.get('name', '').lower()
            
            # Add techniques based on evidence type
            for key, techniques in technique_mapping.items():
                if key in evidence_type:
                    mitre_patterns.extend(techniques)
            
            # Enhanced content-based technique detection
            content_analysis = {
                'phish': ['T1566.001', 'T1566.002', 'T1566.003'],
                'ransom': ['T1486', 'T1490', 'T1489'],
                'credential': ['T1003', 'T1110', 'T1555', 'T1552'],
                'lateral': ['T1021', 'T1570', 'T1550'],
                'persistence': ['T1547', 'T1543', 'T1136', 'T1505'],
                'defense evasion': ['T1562', 'T1070', 'T1027', 'T1553'],
                'discovery': ['T1018', 'T1087', 'T1069', 'T1046'],
                'collection': ['T1115', 'T1113', 'T1114', 'T1213'],
                'command and control': ['T1071', 'T1090', 'T1573', 'T1105'],
                'exfiltration': ['T1041', 'T1048', 'T1020', 'T1030'],
                'impact': ['T1485', 'T1486', 'T1491', 'T1499']
            }
            
            for keyword, techniques in content_analysis.items():
                if keyword in description or keyword in name:
                    mitre_patterns.extend(techniques)
            
            # Specific pattern detection
            if 'powershell' in description:
                mitre_patterns.extend(['T1059.001', 'T1086'])
            if 'windows' in description and 'command' in description:
                mitre_patterns.append('T1059.003')
            if 'python' in description or '.py' in description:
                mitre_patterns.append('T1059.006')
            if 'macros' in description or 'vba' in description:
                mitre_patterns.append('T1059.005')
            if 'schtasks' in description or 'scheduled task' in description:
                mitre_patterns.append('T1053.005')
            if 'registry' in description:
                mitre_patterns.extend(['T1547.001', 'T1112'])
            if 'service' in description and 'create' in description:
                mitre_patterns.append('T1543.003')
        
        # Remove duplicates and return
        return list(set(mitre_patterns))
    
    def analyze_infrastructure(self, evidence_data: List[Dict]) -> List[str]:
        """Extract infrastructure indicators with enhanced detection"""
        infrastructure = []
        
        ip_pattern = r'\b(?:[0-9]{1,3}\.){3}[0-9]{1,3}\b'
        domain_pattern = r'\b[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?\.([a-zA-Z]{2,})\b'
        hash_pattern = r'\b[a-fA-F0-9]{32,64}\b'  # MD5, SHA1, SHA256
        email_pattern = r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b'
        
        for evidence in evidence_data:
            description = evidence.get('description', '')
            name = evidence.get('name', '')
            content = f"{name} {description}"
            
            # Extract IPs
            ips = re.findall(ip_pattern, content)
            for ip in ips:
                # Basic IP validation
                if all(0 <= int(part) <= 255 for part in ip.split('.')):
                    infrastructure.append(f"C2_IP: {ip}")
            
            # Extract domains
            domains = re.findall(domain_pattern, content)
            for domain in domains:
                full_domain = f"{domain[0]}.{domain[1]}"
                if not any(tld in full_domain for tld in ['example.com', 'test.com', 'local']):
                    infrastructure.append(f"Malicious_Domain: {full_domain}")
            
            # Extract file hashes
            hashes = re.findall(hash_pattern, content)
            for file_hash in hashes:
                if len(file_hash) == 32:
                    infrastructure.append(f"MD5_Hash: {file_hash}")
                elif len(file_hash) == 40:
                    infrastructure.append(f"SHA1_Hash: {file_hash}")
                elif len(file_hash) == 64:
                    infrastructure.append(f"SHA256_Hash: {file_hash}")
            
            # Extract emails
            emails = re.findall(email_pattern, content)
            for email in emails:
                if not any(domain in email for domain in ['example.com', 'test.com']):
                    infrastructure.append(f"Suspicious_Email: {email}")
            
            # Infrastructure type detection
            description_lower = description.lower()
            if any(word in description_lower for word in ['c2', 'command control', 'beacon']):
                infrastructure.append("C2_Server")
            if any(word in description_lower for word in ['vpn', 'proxy']):
                infrastructure.append("Anonymization_Service")
            if any(word in description_lower for word in ['bulletproof hosting']):
                infrastructure.append("Bulletproof_Hosting")
            if any(word in description_lower for word in ['cdn', 'cloudflare']):
                infrastructure.append("CDN_Service")
            if any(word in description_lower for word in ['tor', 'onion']):
                infrastructure.append("Tor_Network")
            if any(word in description_lower for word in ['domain fronting']):
                infrastructure.append("Domain_Fronting")
            if any(word in description_lower for word in ['fast flux']):
                infrastructure.append("Fast_Flux_DNS")
        
        return list(set(infrastructure))
    
    def analyze_operational_patterns(self, evidence_data: List[Dict]) -> Dict[str, Any]:
        """Analyze operational behavior patterns with enhanced detection"""
        patterns = {
            'operational_hours': 'Unknown',
            'timezone_indicators': [],
            'attack_frequency': 'Sporadic',
            'working_hours_pattern': False,
            'weekend_activity': False,
            'peak_hours': []
        }
        
        # Analyze timestamps if available
        timestamps = []
        business_hours_count = 0
        weekend_count = 0
        
        for evidence in evidence_data:
            collected_at = evidence.get('collected_at')
            if collected_at:
                try:
                    if isinstance(collected_at, str):
                        dt = datetime.fromisoformat(collected_at.replace('Z', '+00:00'))
                    else:
                        dt = collected_at
                    timestamps.append(dt)
                    
                    # Check if during business hours (9 AM - 5 PM)
                    if 9 <= dt.hour <= 17:
                        business_hours_count += 1
                    
                    # Check if weekend activity
                    if dt.weekday() >= 5:  # Saturday = 5, Sunday = 6
                        weekend_count += 1
                        
                except (ValueError, AttributeError):
                    continue
        
        if timestamps:
            # Timezone analysis based on activity hours
            if business_hours_count > len(timestamps) * 0.6:  # 60% during business hours
                patterns['operational_hours'] = "09:00-17:00 (Business Hours)"
                patterns['working_hours_pattern'] = True
                patterns['timezone_indicators'] = ["EST/UTC-5", "CET/UTC+1", "PST/UTC-8"]
            else:
                patterns['operational_hours'] = "Variable/24-7"
                patterns['timezone_indicators'] = ["Multiple timezones possible"]
            
            # Weekend activity pattern
            if weekend_count > len(timestamps) * 0.3:  # 30% on weekends
                patterns['weekend_activity'] = True
                patterns['attack_frequency'] = "Continuous"
            else:
                patterns['attack_frequency'] = "Business Days Only"
            
            # Peak hours analysis
            hour_counts = {}
            for ts in timestamps:
                hour = ts.hour
                hour_counts[hour] = hour_counts.get(hour, 0) + 1
            
            if hour_counts:
                max_activity = max(hour_counts.values())
                patterns['peak_hours'] = [f"{h:02d}:00" for h, count in hour_counts.items() 
                                        if count >= max_activity * 0.7]
        
        return patterns
    
    def analyze_geographic_data(self, evidence_data: List[Dict]) -> Dict[str, Any]:
        """Extract geographic intelligence with enhanced analysis"""
        geo_intel = {
            'probable_origin': 'Unknown',
            'target_regions': [],
            'infrastructure_locations': [],
            'language_indicators': [],
            'cultural_indicators': []
        }
        
        region_keywords = {
            'Eastern Europe': ['russian', 'ukrainian', 'belarus', 'poland', 'romania', 
                              'comrade', 'cyrillic', 'moscow', 'kiev'],
            'East Asia': ['chinese', 'mandarin', 'simplified', 'traditional', 'beijing',
                         'shanghai', 'great firewall', 'ccp', 'china'],
            'Southeast Asia': ['vietnamese', 'thai', 'malaysia', 'indonesia', 'philippines',
                              'hanoi', 'bangkok', 'kuala lumpur'],
            'South Asia': ['india', 'pakistan', 'bangladesh', 'hindi', 'urdu', 'delhi',
                          'mumbai', 'islamabad'],
            'Middle East': ['arabic', 'persian', 'iran', 'saudi', 'uae', 'hebrew',
                           'tehran', 'dubai', 'tel aviv'],
            'North America': ['usa', 'canada', 'american', 'english', 'dollar', 'nyc',
                             'california', 'texas', 'washington'],
            'South America': ['brazil', 'portuguese', 'spanish', 'mexico', 'argentina',
                             'chile', 'colombia', 'sao paulo', 'buenos aires'],
            'Western Europe': ['german', 'french', 'british', 'uk', 'london', 'berlin',
                              'paris', 'european union', 'eu'],
            'Africa': ['nigeria', 'south africa', 'egypt', 'kenya', 'lagos', 'cairo',
                      '419 scam', 'advance fee']
        }
        
        for evidence in evidence_data:
            description = evidence.get('description', '').lower()
            name = evidence.get('name', '').lower()
            content = f"{name} {description}"
            
            # Language and cultural indicators
            for region, keywords in region_keywords.items():
                for keyword in keywords:
                    if keyword in content:
                        if region not in geo_intel['probable_origin']:
                            if geo_intel['probable_origin'] == 'Unknown':
                                geo_intel['probable_origin'] = region
                            else:
                                geo_intel['probable_origin'] += f", {region}"
                        
                        if keyword not in geo_intel['language_indicators']:
                            geo_intel['language_indicators'].append(keyword)
            
            # Target region analysis
            target_mapping = {
                'europe': ['europe', 'eu', 'eastern europe', 'western europe', 'uk', 'germany', 'france'],
                'asia pacific': ['asia', 'apac', 'southeast asia', 'japan', 'korea', 'australia'],
                'north america': ['us', 'usa', 'america', 'canada', 'united states'],
                'middle east': ['middle east', 'uae', 'saudi', 'qatar', 'dubai'],
                'global': ['global', 'worldwide', 'international', 'multiple regions']
            }
            
            for region, keywords in target_mapping.items():
                for keyword in keywords:
                    if keyword in content and region not in geo_intel['target_regions']:
                        geo_intel['target_regions'].append(region)
            
            # Infrastructure location hints
            if any(word in content for word in ['european server', 'eu hosting']):
                geo_intel['infrastructure_locations'].append('Europe')
            if any(word in content for word in ['asian server', 'apac hosting']):
                geo_intel['infrastructure_locations'].append('Asia Pacific')
            if any(word in content for word in ['us server', 'american hosting']):
                geo_intel['infrastructure_locations'].append('North America')
        
        # Remove duplicates and clean up
        geo_intel['target_regions'] = list(set(geo_intel['target_regions']))
        geo_intel['infrastructure_locations'] = list(set(geo_intel['infrastructure_locations']))
        
        # If no specific origin detected, provide general assessment
        if geo_intel['probable_origin'] == 'Unknown':
            if geo_intel['target_regions']:
                geo_intel['probable_origin'] = f"Unknown (Targeting: {', '.join(geo_intel['target_regions'][:2])})"
            else:
                geo_intel['probable_origin'] = "Global/Unknown"
        
        return geo_intel
    
    def extract_iocs(self, evidence_data: List[Dict]) -> List[str]:
        """Extract Indicators of Compromise with enhanced detection"""
        iocs = []
        
        for evidence in evidence_data:
            description = evidence.get('description', '').lower()
            name = evidence.get('name', '').lower()
            content = f"{name} {description}"
            
            # Enhanced IOC detection
            ioc_patterns = {
                'File_Hash': ['md5', 'sha1', 'sha256', 'file hash'],
                'Suspicious_IP': ['ip address', 'c2 ip', 'malicious ip'],
                'Malicious_Domain': ['domain', 'url', 'dns', 'phishing domain'],
                'Malicious_URL': ['http://', 'https://', 'malicious url', 'phishing url'],
                'Registry_Key': ['registry', 'reg key', 'hkey_', 'run key'],
                'Mutex': ['mutex', 'global\\', 'local\\'],
                'Process_Name': ['process', 'executable', '.exe', 'malicious process'],
                'Service_Name': ['service', 'windows service', 'created service'],
                'Scheduled_Task': ['scheduled task', 'schtasks', 'task scheduler'],
                'Network_Signature': ['port', 'protocol', 'packet', 'network signature'],
                'Email_Address': ['email', '@', 'phishing email', 'spoofed email'],
                'User_Agent': ['user agent', 'http user agent', 'browser string'],
                'JA3_SSL': ['ja3', 'ssl fingerprint', 'tls fingerprint']
            }
            
            for ioc_type, keywords in ioc_patterns.items():
                for keyword in keywords:
                    if keyword in content and ioc_type not in iocs:
                        iocs.append(ioc_type)
            
            # Specific advanced IOCs
            if any(word in content for word in ['beacon', 'c2', 'command and control']):
                if 'C2_Communication' not in iocs:
                    iocs.append('C2_Communication')
            if any(word in content for word in ['lateral movement', 'psexec', 'wmic']):
                if 'Lateral_Movement_Tool' not in iocs:
                    iocs.append('Lateral_Movement_Tool')
            if any(word in content for word in ['persistence', 'startup', 'autostart']):
                if 'Persistence_Mechanism' not in iocs:
                    iocs.append('Persistence_Mechanism')
        
        return list(set(iocs))
    
    def generate_behavioral_analysis(self, evidence_data: List[Dict]) -> str:
        """Generate comprehensive behavioral analysis"""
        behavioral_aspects = []
        
        # Analyze attack sophistication
        skill_level = self.assess_skill_level(evidence_data)
        if skill_level in ['EXPERT', 'ADVANCED']:
            behavioral_aspects.append("Demonstrates sophisticated tradecraft with advanced evasion techniques")
        else:
            behavioral_aspects.append("Shows basic to intermediate skill level with standard attack methods")
        
        # Analyze operational patterns
        op_patterns = self.analyze_operational_patterns(evidence_data)
        if op_patterns['working_hours_pattern']:
            behavioral_aspects.append("Operates primarily during business hours, suggesting professional organization")
        if op_patterns['weekend_activity']:
            behavioral_aspects.append("Active during weekends, indicating dedicated operation")
        
        # Analyze targeting patterns
        geo_intel = self.analyze_geographic_data(evidence_data)
        if geo_intel['target_regions']:
            behavioral_aspects.append(f"Focuses on targets in {', '.join(geo_intel['target_regions'])}")
        
        # Analyze infrastructure usage
        infrastructure = self.analyze_infrastructure(evidence_data)
        if any('Tor' in item for item in infrastructure):
            behavioral_aspects.append("Utilizes Tor network for operational security")
        if any('Bulletproof' in item for item in infrastructure):
            behavioral_aspects.append("Uses bulletproof hosting services for infrastructure")
        
        # Analyze persistence and stealth
        attack_patterns = self.extract_attack_patterns(evidence_data)
        if any('T1547' in pattern for pattern in attack_patterns):  # Boot or Logon Autostart Execution
            behavioral_aspects.append("Implements persistence mechanisms for long-term access")
        if any('T1027' in pattern for pattern in attack_patterns):  # Obfuscated Files or Information
            behavioral_aspects.append("Uses code obfuscation to evade detection")
        
        # Generate final behavioral summary
        if behavioral_aspects:
            summary = "Behavioral Analysis: " + ". ".join(behavioral_aspects) + "."
        else:
            summary = "Behavioral patterns inconclusive based on available evidence."
        
        return summary
    
    def infer_motivations(self, evidence_data: List[Dict]) -> List[str]:
        """Infer attacker motivations from evidence"""
        motivations = []
        motivation_indicators = {
            'Financial Gain': ['ransom', 'extortion', 'banking', 'cryptocurrency', 'money', 
                              'profit', 'financial', 'wire transfer', 'payment'],
            'Espionage': ['government', 'military', 'intellectual property', 'trade secret',
                         'classified', 'sensitive', 'research', 'development'],
            'Hacktivism': ['political', 'activism', 'protest', 'government', 'corporate',
                          'social justice', 'ideological'],
            'Cyber Warfare': ['nation state', 'critical infrastructure', 'government',
                             'military', 'espionage', 'sabotage'],
            'Data Theft': ['personal information', 'credentials', 'credit card', 'ssn',
                          'personal data', 'identity', 'records'],
            'Service Disruption': ['ddos', 'disruption', 'downtime', 'availability',
                                  'service outage', 'operations']
        }
        
        for evidence in evidence_data:
            description = evidence.get('description', '').lower()
            
            for motivation, keywords in motivation_indicators.items():
                for keyword in keywords:
                    if keyword in description and motivation not in motivations:
                        motivations.append(motivation)
        
        # If no specific motivations detected, provide default based on evidence
        if not motivations:
            if any(ev.get('type') in ['MALWARE_SAMPLE', 'NETWORK_LOGS'] for ev in evidence_data):
                motivations.append('Cyber Crime')
            else:
                motivations.append('Unknown Motivation')
        
        return motivations
    
    def extract_primary_techniques(self, evidence_data: List[Dict]) -> List[str]:
        """Extract primary attack techniques"""
        techniques = []
        
        for evidence in evidence_data:
            evidence_type = evidence.get('type', '')
            description = evidence.get('description', '').lower()
            
            # Map evidence types to techniques
            technique_mapping = {
                'NETWORK_LOGS': ['Network Intrusion', 'C2 Communication', 'Data Exfiltration'],
                'MALWARE_SAMPLE': ['Malware Deployment', 'System Compromise', 'Persistence'],
                'EMAIL_HEADERS': ['Phishing', 'Social Engineering', 'Initial Access'],
                'BROWSER_HISTORY': ['Reconnaissance', 'Information Gathering'],
                'MEMORY_DUMP': ['Forensic Analysis', 'Malware Analysis', 'Incident Response'],
                'SOCIAL_MEDIA': ['OSINT', 'Target Research', 'Social Engineering']
            }
            
            if evidence_type in technique_mapping:
                techniques.extend(technique_mapping[evidence_type])
            
            # Content-based technique extraction
            if 'phish' in description:
                techniques.append('Email Phishing')
            if 'ransom' in description:
                techniques.append('Ransomware Attack')
            if 'lateral' in description:
                techniques.append('Lateral Movement')
            if 'credential' in description:
                techniques.append('Credential Theft')
            if 'data' in description and 'exfiltrat' in description:
                techniques.append('Data Exfiltration')
        
        return list(set(techniques))
    
    def analyze_relationships(self, evidence_data: List[Dict]) -> Dict[str, Any]:
        """PHASE 2: Analyze relationships to other threats"""
        relationships = {
            'related_campaigns': [],
            'shared_infrastructure': [],
            'attribution_confidence': 'Low',
            'threat_actor_clusters': [],
            'campaign_links': []
        }
        
        # Analyze for known campaign indicators
        campaign_indicators = {
            'APT28': ['sofa', 'sednit', 'fancy bear', 'x-agent', 'x-tunnel'],
            'APT29': ['cozy bear', 'the dukes', 'minidionis', 'cosmicduke'],
            'Lazarus Group': ['hidden cobra', 'applejeus', 'bankshot', 'ratankba'],
            'FIN7': ['carbanak', 'backswitch', 'ananaskit', 'tdrop'],
            'Cobalt Group': ['cobalt gang', 'cobalt strike', 'beacon', 'mimikatz']
        }
        
        for evidence in evidence_data:
            description = evidence.get('description', '').lower()
            
            for campaign, indicators in campaign_indicators.items():
                for indicator in indicators:
                    if indicator in description and campaign not in relationships['related_campaigns']:
                        relationships['related_campaigns'].append(campaign)
                        relationships['attribution_confidence'] = 'Medium'
        
        # Infrastructure-based relationships
        infrastructure = self.analyze_infrastructure(evidence_data)
        known_infrastructure = {
            'APT28': ['185.159.82.121', 'sofacy.com', 'x-tunnel'],
            'FIN7': ['carbanak.com', 'bateleur', 'tdrop payload']
        }
        
        for infra_item in infrastructure:
            for actor, known_items in known_infrastructure.items():
                for known_item in known_items:
                    if known_item.lower() in infra_item.lower():
                        relationships['shared_infrastructure'].append(f"{actor}: {known_item}")
                        relationships['attribution_confidence'] = 'High'
        
        return relationships
    
    def generate_predictions(self, analysis: Dict, evidence_data: List[Dict]) -> Dict[str, Any]:
        """PHASE 3: Generate predictive analysis"""
        predictions = {
            'likely_targets': [],
            'escalation_risk': 'Low',
            'recommended_countermeasures': [],
            'timeline_prediction': 'Short-term',
            'impact_assessment': 'Limited'
        }
        
        # Target prediction based on current patterns
        current_targets = analysis.get('geographic_intel', {}).get('target_regions', [])
        motivations = analysis.get('motivations', [])
        techniques = analysis.get('primary_techniques', [])
        
        if 'Financial Gain' in motivations:
            predictions['likely_targets'].extend(['Financial Institutions', 'E-commerce', 'Cryptocurrency Exchanges'])
            predictions['escalation_risk'] = 'Medium'
        if 'Espionage' in motivations:
            predictions['likely_targets'].extend(['Government Agencies', 'Defense Contractors', 'Research Institutions'])
            predictions['escalation_risk'] = 'High'
        if any('ransom' in tech.lower() for tech in techniques):
            predictions['likely_targets'].extend(['Healthcare', 'Education', 'Critical Infrastructure'])
            predictions['impact_assessment'] = 'Severe'
        
        # Countermeasure recommendations
        if any('phish' in tech.lower() for tech in techniques):
            predictions['recommended_countermeasures'].append('Implement advanced email filtering and DMARC')
        if any('lateral' in tech.lower() for tech in techniques):
            predictions['recommended_countermeasures'].append('Enforce network segmentation and monitor lateral movement')
        if any('credential' in tech.lower() for tech in techniques):
            predictions['recommended_countermeasures'].append('Enable multi-factor authentication and credential monitoring')
        
        # Default recommendations
        if not predictions['recommended_countermeasures']:
            predictions['recommended_countermeasures'].extend([
                'Monitor for IOCs in network traffic',
                'Conduct security awareness training',
                'Implement endpoint detection and response'
            ])
        
        return predictions
    
    def generate_summary(self, analysis: Dict) -> str:
        """Generate comprehensive AI summary"""
        summary_parts = []
        
        # Basic profile summary
        summary_parts.append(
            f"Threat actor assessed as {analysis.get('skill_level', 'Unknown')} skill level "
            f"with {analysis.get('threat_level', 'Unknown')} threat rating."
        )
        
        # Geographic and operational summary
        geo_intel = analysis.get('geographic_intel', {})
        if geo_intel.get('probable_origin') != 'Unknown':
            summary_parts.append(
                f"Probable origin: {geo_intel.get('probable_origin')}. "
                f"Primary targets: {', '.join(geo_intel.get('target_regions', ['Various']))}."
            )
        
        # Motivations and techniques
        motivations = analysis.get('motivations', [])
        if motivations:
            summary_parts.append(
                f"Primary motivations: {', '.join(motivations)}. "
                f"Key techniques include {', '.join(analysis.get('primary_techniques', ['Various'])[:3])}."
            )
        
        # Infrastructure and IOCs
        infrastructure = analysis.get('infrastructure', [])
        if infrastructure:
            summary_parts.append(
                f"Infrastructure analysis revealed {len(infrastructure)} distinct indicators "
                f"including C2 servers and communication channels."
            )
        
        # Confidence statement
        confidence = analysis.get('confidence_score', 0)
        summary_parts.append(
            f"Analysis confidence: {confidence:.0%} based on {len(analysis.get('attack_patterns', []))} "
            f"identified attack patterns and infrastructure indicators."
        )
        
        return " ".join(summary_parts)
    
    def calculate_confidence(self, evidence_data: List[Dict]) -> float:
        """Calculate overall analysis confidence with enhanced factors"""
        if not evidence_data:
            return 0.0
        
        confidence_factors = {
            'evidence_count': min(len(evidence_data) * 0.1, 0.3),  # Max 30% for evidence volume
            'evidence_diversity': len(set(ev.get('type', '') for ev in evidence_data)) * 0.05,  # Max 20%
            'technical_indicators': 0.0,
            'behavioral_consistency': 0.0,
            'infrastructure_complexity': 0.0
        }
        
        # Technical indicators confidence
        technical_terms = ['malware', 'exploit', 'vulnerability', 'payload', 'injection']
        tech_count = sum(1 for ev in evidence_data 
                        if any(term in ev.get('description', '').lower() 
                              for term in technical_terms))
        confidence_factors['technical_indicators'] = min(tech_count * 0.05, 0.2)
        
        # Behavioral consistency (similar patterns across evidence)
        unique_patterns = len(self.extract_attack_patterns(evidence_data))
        confidence_factors['behavioral_consistency'] = min(unique_patterns * 0.03, 0.15)
        
        # Infrastructure complexity confidence
        infrastructure_count = len(self.analyze_infrastructure(evidence_data))
        confidence_factors['infrastructure_complexity'] = min(infrastructure_count * 0.02, 0.15)
        
        total_confidence = sum(confidence_factors.values())
        
        # Cap at 95% to allow for uncertainty
        return min(total_confidence, 0.95)
    
    def assess_threat_level(self, evidence_data: List[Dict]) -> str:
        """Assess overall threat level with enhanced analysis"""
        if not evidence_data:
            return "LOW"
        
        threat_indicators = {
            'critical_evidence': 0,
            'sophistication_indicators': 0,
            'impact_potential': 0,
            'scale_indicators': 0
        }
        
        for evidence in evidence_data:
            evidence_type = evidence.get('type', '')
            description = evidence.get('description', '').lower()
            
            # Critical evidence types
            if evidence_type in ['MALWARE_SAMPLE', 'MEMORY_DUMP']:
                threat_indicators['critical_evidence'] += 3
            elif evidence_type in ['NETWORK_LOGS', 'EMAIL_HEADERS']:
                threat_indicators['critical_evidence'] += 2
            elif evidence_type in ['BROWSER_HISTORY', 'SOCIAL_MEDIA']:
                threat_indicators['critical_evidence'] += 1
            
            # Sophistication indicators
            if any(word in description for word in ['advanced', 'sophisticated', 'custom', 'bespoke']):
                threat_indicators['sophistication_indicators'] += 2
            elif any(word in description for word in ['evasion', 'obfuscation', 'persistence']):
                threat_indicators['sophistication_indicators'] += 1
            
            # Impact potential
            if any(word in description for word in ['critical', 'emergency', 'breach', 'compromise']):
                threat_indicators['impact_potential'] += 3
            elif any(word in description for word in ['sensitive', 'confidential', 'financial']):
                threat_indicators['impact_potential'] += 2
            elif any(word in description for word in ['suspicious', 'malicious', 'unauthorized']):
                threat_indicators['impact_potential'] += 1
            
            # Scale indicators
            if any(word in description for word in ['multiple', 'widespread', 'campaign']):
                threat_indicators['scale_indicators'] += 2
            elif any(word in description for word in ['repeated', 'ongoing', 'persistent']):
                threat_indicators['scale_indicators'] += 1
        
        total_score = sum(threat_indicators.values())
        
        if total_score >= 15:
            return "CRITICAL"
        elif total_score >= 10:
            return "HIGH"
        elif total_score >= 5:
            return "MEDIUM"
        else:
            return "LOW"

# Utility function to create profile from evidence
def create_criminal_profile_from_evidence(evidence_data: List[Dict], case_id: int, user_id: int = None) -> Dict[str, Any]:
    """Main function to create a criminal profile from evidence data"""
    profiler = EnhancedCriminalProfiler()
    
    try:
        # Perform comprehensive analysis
        analysis = profiler.analyze_evidence(evidence_data)
        
        # Construct profile data
        profile_data = {
            'alias': f"APT-{case_id}-{datetime.now().strftime('%Y%m%d')}",
            'related_case': case_id,
            'threat_level': analysis['threat_level'],
            'skill_level': analysis['skill_level'],
            'attack_patterns': analysis['attack_patterns'],
            'primary_techniques': analysis['primary_techniques'],
            'motivations': analysis['motivations'],
            'infrastructure': analysis['infrastructure'],
            'iocs': analysis['iocs'],
            'operational_hours': analysis['operational_patterns']['operational_hours'],
            'probable_origin': analysis['geographic_intel']['probable_origin'],
            'behavioral_analysis': analysis['behavioral_analysis'],
            'ai_generated_summary': analysis['ai_generated_summary'],
            'ai_confidence': analysis['confidence_score'],
            'confidence_score': analysis['confidence_score'],
            'ai_model_version': analysis['ai_model_version'],
            'campaign_affiliation': ', '.join(analysis['relationships']['related_campaigns']),
            'predicted_targets': analysis['predictions']['likely_targets'],
            'generated_by': user_id,
            'status': 'DRAFT'
        }
        
        return {
            'success': True,
            'profile': profile_data,
            'analysis_metadata': {
                'evidence_processed': len(evidence_data),
                'models_used': analysis.get('models_loaded', False),
                'analysis_timestamp': datetime.now().isoformat()
            }
        }
        
    except Exception as e:
        logger.error(f"Profile generation failed: {str(e)}")
        return {
            'success': False,
            'error': f"Profile generation failed: {str(e)}",
            'profile': None
        }
        
# Add this function to ai_service/profiler.py (at the end of the file)
def criminal_profiler(evidence_data, case_id=None, user_id=None):
    """
    Main criminal profiler function - interface for the API
    This wraps the EnhancedCriminalProfiler class for easy import
    """
    try:
        # Use the existing function that's already in your file
        result = create_criminal_profile_from_evidence(evidence_data, case_id, user_id)
        return result
    except Exception as e:
        logger.error(f"Criminal profiling failed: {str(e)}")
        return {
            'success': False,
            'error': f"Criminal profiling failed: {str(e)}",
            'profile': None
        }

# Create global instance - THIS FIXES THE ERROR
criminal_profiler_instance = EnhancedCriminalProfiler()
logger.info("[SUCCESS] CriminalProfiler instance created successfully")