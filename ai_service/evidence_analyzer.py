import re
import json
import logging
import numpy as np
from typing import Dict, List, Any
from datetime import datetime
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

# Import the enhanced profiler
from .profiler import EnhancedCriminalProfiler

class EvidenceAnalyzer:
    """
    AI-powered evidence analysis with enhanced criminal profiling features
    Integrates with EnhancedCriminalProfiler for professional profiling
    """
    
    def __init__(self):
        try:
            self.profiler = EnhancedCriminalProfiler()
            logger.info("[SUCCESS] EvidenceAnalyzer initialized with EnhancedCriminalProfiler")
        except Exception as e:
            logger.error(f"[ERROR] Failed to initialize EnhancedCriminalProfiler: {e}")
            self.profiler = None
        
        self.ioc_patterns = {
            'ip_address': r'\b(?:[0-9]{1,3}\.){3}[0-9]{1,3}\b',
            'domain': r'\b([a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}\b',
            'hash': r'\b[a-fA-F0-9]{32,64}\b',
            'email': r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b',
            'url': r'https?://(?:[-\w.]|(?:%[\da-fA-F]{2}))+',
            'cve': r'\bCVE-\d{4}-\d{4,7}\b',
            'bitcoin': r'\b[13][a-km-zA-HJ-NP-Z1-9]{25,34}\b',
            'registry_key': r'HKEY_[A-Z_]+\\[\\\w\s\.-]+',
            'mutex': r'[A-Za-z0-9]{8}-[A-Za-z0-9]{4}-[A-Za-z0-9]{4}-[A-Za-z0-9]{4}-[A-Za-z0-9]{12}'
        }
        
        # Enhanced criminal behavior patterns
        self.behavior_patterns = {
            'working_hours': [9, 17],  # 9 AM - 5 PM
            'high_activity_threshold': 10,
            'sophistication_indicators': ['bypass', 'evasion', 'persistence', 'lateral', 'obfuscated'],
            'professional_indicators': ['business hours', 'working hours', 'scheduled', 'coordinated']
        }

    def analyze_evidence_batch(self, evidence_list: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Analyze multiple evidence items for comprehensive criminal profiling
        Returns enhanced analysis compatible with the new profiler
        """
        try:
            # Check if profiler is available
            if not self.profiler:
                return self._fallback_analysis(evidence_list)
            
            # Use the enhanced profiler for comprehensive analysis
            profiler_analysis = self.profiler.analyze_evidence(evidence_list)
            
            # Enhanced individual evidence analysis
            individual_analyses = []
            for evidence in evidence_list:
                individual_analysis = self.analyze_evidence(evidence)
                individual_analyses.append(individual_analysis)
            
            # Combine results for comprehensive profiling
            combined_analysis = {
                'profiler_analysis': profiler_analysis,
                'individual_analyses': individual_analyses,
                'summary_metrics': self._generate_summary_metrics(individual_analyses, profiler_analysis),
                'criminal_profile_ready': len(evidence_list) >= 3,  # Minimum evidence for good profile
                'analysis_timestamp': datetime.now().isoformat(),
                'analysis_method': 'AI_ENHANCED'
            }
            
            logger.info(f"[SUCCESS] Batch analysis completed for {len(evidence_list)} evidence items")
            return combined_analysis
            
        except Exception as e:
            logger.error(f"[ERROR] Batch evidence analysis failed: {e}")
            return self._fallback_analysis(evidence_list)
    
    def _fallback_analysis(self, evidence_list: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Fallback analysis when profiler is not available"""
        logger.warning("[WARNING] Using fallback rule-based analysis")
        
        individual_analyses = []
        for evidence in evidence_list:
            individual_analysis = self.analyze_evidence(evidence)
            individual_analyses.append(individual_analysis)
        
        return {
            'profiler_analysis': {
                'threat_level': 'UNKNOWN',
                'skill_level': 'UNKNOWN',
                'confidence_score': 0.5,
                'models_loaded': False,
                'analysis_method': 'RULE_BASED_FALLBACK'
            },
            'individual_analyses': individual_analyses,
            'summary_metrics': self._generate_summary_metrics(individual_analyses, {}),
            'criminal_profile_ready': False,
            'analysis_timestamp': datetime.now().isoformat(),
            'analysis_method': 'RULE_BASED_FALLBACK'
        }

    def analyze_evidence(self, evidence: Dict[str, Any]) -> Dict[str, Any]:
        """
        Analyze single evidence item with enhanced criminal profiling
        """
        analysis_result = {
            'iocs': [],
            'risk_score': 0,
            'techniques_identified': [],
            'confidence': 0.5,
            'criminal_insights': {},
            'behavioral_patterns': [],
            'skill_assessment': {},
            'mitre_attack': [],
            'infrastructure_analysis': {},
            'operational_patterns': {},
            'analysis_method': 'RULE_BASED'
        }
        
        try:
            # Extract IOCs from evidence
            iocs = self._extract_iocs(evidence)
            analysis_result['iocs'] = iocs
            
            # Calculate risk score with enhanced factors
            analysis_result['risk_score'] = self._calculate_enhanced_risk_score(evidence, iocs)
            
            # Identify techniques with MITRE ATT&CK mapping
            analysis_result['techniques_identified'] = self._identify_techniques(evidence, iocs)
            analysis_result['mitre_attack'] = self._extract_mitre_techniques(evidence, iocs)
            
            # Calculate confidence with profiling factors
            analysis_result['confidence'] = self._calculate_confidence(evidence, iocs)
            
            # Enhanced criminal profiling insights
            analysis_result['criminal_insights'] = self._extract_enhanced_criminal_insights(evidence, iocs)
            analysis_result['behavioral_patterns'] = self._analyze_behavioral_patterns(evidence)
            analysis_result['skill_assessment'] = self._assess_enhanced_skill_level(evidence, iocs)
            analysis_result['infrastructure_analysis'] = self._analyze_infrastructure(evidence, iocs)
            analysis_result['operational_patterns'] = self._analyze_operational_patterns(evidence)
            
            analysis_result['analysis_method'] = 'AI_ENHANCED'
            
        except Exception as e:
            logger.error(f"[ERROR] Evidence analysis failed: {e}")
            # Return basic analysis with error information
            analysis_result['error'] = str(e)
            analysis_result['analysis_method'] = 'RULE_BASED_WITH_ERRORS'
        
        return analysis_result
    
    def _extract_iocs(self, evidence: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Extract Indicators of Compromise with enhanced criminal context"""
        iocs = []
        text_data = ""
        
        # Combine description and extracted data for analysis
        if evidence.get('description'):
            text_data += evidence['description'] + " "
        
        if evidence.get('extracted_data'):
            if isinstance(evidence['extracted_data'], dict):
                text_data += json.dumps(evidence['extracted_data']) + " "
            else:
                text_data += str(evidence['extracted_data']) + " "
        
        # Extract different types of IOCs
        for ioc_type, pattern in self.ioc_patterns.items():
            try:
                matches = re.findall(pattern, text_data)
                for match in matches:
                    if isinstance(match, tuple):
                        match = match[0]  # Take first group for complex patterns
                    
                    iocs.append({
                        'type': ioc_type,
                        'value': match,
                        'confidence': 0.8,
                        'criminal_context': self._get_enhanced_criminal_context(ioc_type, match, evidence),
                        'profiling_relevance': self._assess_profiling_relevance(ioc_type, match)
                    })
            except Exception as e:
                logger.warning(f"[WARNING] Failed to extract {ioc_type} IOCs: {e}")
                continue
        
        return iocs
    
    def _get_enhanced_criminal_context(self, ioc_type: str, value: str, evidence: Dict[str, Any]) -> str:
        """Add enhanced criminal profiling context to IOCs"""
        context_map = {
            'ip_address': 'Infrastructure analysis: Geo-location, hosting provider, historical reputation',
            'domain': 'Domain intelligence: Registration patterns, DNS history, associated threats',
            'hash': 'Malware analysis: Family identification, tool signatures, campaign attribution',
            'email': 'Social engineering: Communication patterns, targeting methods, persona analysis',
            'url': 'Distribution infrastructure: Landing pages, redirection chains, exploit kits',
            'cve': 'Technical capability: Exploit sophistication, targeting precision, tool development',
            'bitcoin': 'Financial infrastructure: Payment methods, money laundering patterns, monetization',
            'registry_key': 'Persistence mechanisms: Auto-start locations, system modification patterns',
            'mutex': 'Malware coordination: Instance control, anti-analysis techniques'
        }
        return context_map.get(ioc_type, 'General criminal indicator with profiling potential')
    
    def _assess_profiling_relevance(self, ioc_type: str, value: str) -> str:
        """Assess how relevant this IOC is for criminal profiling"""
        high_relevance = ['hash', 'cve', 'bitcoin', 'registry_key', 'mutex']
        medium_relevance = ['ip_address', 'domain', 'url']
        low_relevance = ['email']
        
        if ioc_type in high_relevance:
            return 'HIGH'
        elif ioc_type in medium_relevance:
            return 'MEDIUM'
        else:
            return 'LOW'
    
    def _calculate_enhanced_risk_score(self, evidence: Dict[str, Any], iocs: List[Dict]) -> float:
        """Calculate enhanced risk score with criminal profiling factors"""
        risk_score = 0.0
        
        # Base risk from evidence type
        evidence_type_risk = {
            'MALWARE_SAMPLE': 0.8,
            'NETWORK_LOGS': 0.6,
            'EMAIL_HEADERS': 0.5,
            'MEMORY_DUMP': 0.7,
            'DISK_IMAGE': 0.6,
            'BROWSER_HISTORY': 0.4,
            'SOCIAL_MEDIA': 0.3,
            'FINANCIAL_LOGS': 0.9,
            'TRANSACTION_LOGS': 0.8,
            'OTHER': 0.3
        }
        
        risk_score += evidence_type_risk.get(evidence.get('type', 'OTHER'), 0.3)
        
        # Enhanced IOC risk weighting
        ioc_weights = {
            'ip_address': 0.1,
            'domain': 0.1,
            'hash': 0.15,
            'email': 0.08,
            'url': 0.12,
            'cve': 0.2,
            'bitcoin': 0.25,
            'registry_key': 0.18,
            'mutex': 0.15
        }
        
        for ioc in iocs:
            risk_score += ioc_weights.get(ioc['type'], 0.05)
        
        # Temporal risk analysis
        if evidence.get('timestamp'):
            risk_score += self._analyze_temporal_risk(evidence['timestamp'])
        
        # Criminal sophistication risk
        risk_score += self._assess_criminal_sophistication_risk(evidence, iocs)
        
        # Cap at 1.0
        return min(risk_score, 1.0)
    
    def _assess_criminal_sophistication_risk(self, evidence: Dict[str, Any], iocs: List[Dict]) -> float:
        """Assess risk based on criminal sophistication indicators"""
        sophistication_score = 0.0
        description = evidence.get('description', '').lower()
        
        # Advanced technique indicators
        advanced_indicators = [
            'fileless', 'memory-only', 'living off the land', 'lotl',
            'amsi bypass', 'etw bypass', 'code signing', 'digital signature',
            'lateral movement', 'domain admin', 'golden ticket', 'pass the hash'
        ]
        
        for indicator in advanced_indicators:
            if indicator in description:
                sophistication_score += 0.1
        
        # Infrastructure complexity
        unique_ioc_types = len(set(ioc['type'] for ioc in iocs))
        sophistication_score += min(unique_ioc_types * 0.05, 0.2)
        
        return min(sophistication_score, 0.3)
    
    def _analyze_temporal_risk(self, timestamp: str) -> float:
        """Analyze timing patterns for criminal behavior profiling"""
        try:
            event_time = datetime.fromisoformat(timestamp.replace('Z', '+00:00'))
            hour = event_time.hour
            weekday = event_time.weekday()
            
            risk_adjustment = 0.0
            
            # Professional attackers often work business hours
            if 9 <= hour <= 17:
                risk_adjustment += 0.15  # Higher risk - professional operation
            # Late night activity suggests dedicated attackers
            elif 0 <= hour <= 4:
                risk_adjustment += 0.2   # Very high risk - dedicated operation
            # Weekend activity suggests non-professional or highly motivated
            elif weekday >= 5:  # Weekend
                risk_adjustment += 0.1
            
            return risk_adjustment
        except:
            pass
        
        return 0.0
    
    def _identify_techniques(self, evidence: Dict[str, Any], iocs: List[Dict]) -> List[str]:
        """Identify attack techniques with enhanced MITRE ATT&CK mapping"""
        techniques = []
        evidence_type = evidence.get('type', '')
        description = evidence.get('description', '').lower()
        
        # Enhanced technique mapping
        technique_mapping = {
            'MALWARE_SAMPLE': [
                'Malware Deployment', 'System Compromise', 'Persistence Mechanisms',
                'Defense Evasion', 'Command and Control'
            ],
            'NETWORK_LOGS': [
                'Network Reconnaissance', 'C2 Communication', 'Data Exfiltration',
                'Lateral Movement', 'Traffic Obfuscation'
            ],
            'EMAIL_HEADERS': [
                'Phishing Campaign', 'Social Engineering', 'Initial Access',
                'Credential Harvesting', 'Information Gathering'
            ],
            'MEMORY_DUMP': [
                'Memory Analysis', 'Process Injection', 'Credential Dumping',
                'Malware Analysis', 'Incident Response'
            ],
            'DISK_IMAGE': [
                'Forensic Analysis', 'Data Collection', 'Persistence Analysis',
                'Artifact Recovery', 'Timeline Analysis'
            ],
            'FINANCIAL_LOGS': [
                'Financial Fraud', 'Transaction Analysis', 'Money Laundering',
                'Cryptocurrency Tracking', 'Economic Crime'
            ],
            'SOCIAL_MEDIA': [
                'OSINT Gathering', 'Target Research', 'Social Engineering',
                'Persona Development', 'Influence Operations'
            ]
        }
        
        # Add techniques based on evidence type
        if evidence_type in technique_mapping:
            techniques.extend(technique_mapping[evidence_type])
        
        # Enhanced content-based technique extraction
        technique_indicators = {
            'ransom': 'Ransomware Attack',
            'phish': 'Phishing Operation',
            'lateral': 'Lateral Movement',
            'credential': 'Credential Theft',
            'data exfiltration': 'Data Theft',
            'persistence': 'Persistence Establishment',
            'evasion': 'Defense Evasion',
            'reconnaissance': 'Target Reconnaissance',
            'c2': 'Command and Control',
            'privilege escalation': 'Privilege Escalation'
        }
        
        for indicator, technique in technique_indicators.items():
            if indicator in description and technique not in techniques:
                techniques.append(technique)
        
        return list(set(techniques))
    
    def _extract_mitre_techniques(self, evidence: Dict[str, Any], iocs: List[Dict]) -> List[str]:
        """Extract specific MITRE ATT&CK techniques"""
        mitre_techniques = []
        description = evidence.get('description', '').lower()
        
        # MITRE technique mapping based on content analysis
        mitre_mapping = {
            't1566.001': 'phish' in description,
            't1486': 'ransom' in description,
            't1021': 'lateral' in description or 'psexec' in description,
            't1003': 'credential' in description or 'lsass' in description,
            't1048': 'exfiltrat' in description,
            't1547': 'persistence' in description or 'startup' in description,
            't1562': 'evasion' in description or 'bypass' in description,
            't1589': 'reconnaissance' in description or 'scan' in description,
            't1071': 'c2' in description or 'command control' in description,
            't1055': 'injection' in description or 'memory' in description
        }
        
        for technique, condition in mitre_mapping.items():
            if condition:
                mitre_techniques.append(technique)
        
        return mitre_techniques
    
    def _calculate_confidence(self, evidence: Dict[str, Any], iocs: List[Dict]) -> float:
        """Calculate analysis confidence with enhanced profiling factors"""
        confidence = 0.5  # Base confidence
        
        # Increase confidence with more IOCs
        if iocs:
            confidence += min(len(iocs) * 0.08, 0.3)
        
        # Increase confidence with detailed description
        if evidence.get('description'):
            desc_length = len(evidence['description'])
            if desc_length > 100:
                confidence += 0.1
            if desc_length > 500:
                confidence += 0.15
        
        # Increase confidence with temporal data
        if evidence.get('timestamp'):
            confidence += 0.1
        
        # Increase confidence with file attachments
        if evidence.get('file_url') or evidence.get('file_content'):
            confidence += 0.15
        
        # Decrease confidence for vague evidence
        vague_indicators = ['unknown', 'unclear', 'suspicious', 'possible']
        if any(indicator in evidence.get('description', '').lower() for indicator in vague_indicators):
            confidence -= 0.1
        
        return max(0.1, min(confidence, 0.95))
    
    def _extract_enhanced_criminal_insights(self, evidence: Dict[str, Any], iocs: List[Dict]) -> Dict[str, Any]:
        """Extract enhanced insights for criminal profiling"""
        insights = {
            'technical_sophistication': 0.0,
            'operational_security': 0.0,
            'persistence_level': 0.0,
            'financial_motivation': False,
            'data_targeting': False,
            'campaign_indicators': [],
            'resource_level': 'INDIVIDUAL',  # INDIVIDUAL, GROUP, STATE_SPONSORED
            'attribution_confidence': 'LOW'
        }
        
        description = evidence.get('description', '').lower()
        
        # Technical sophistication indicators
        tech_indicators = [
            'advanced', 'sophisticated', 'bypass', 'evasion', 'memory', 'kernel',
            'fileless', 'signature', 'obfuscated', 'packed', 'polymorphic'
        ]
        tech_score = sum(0.1 for indicator in tech_indicators if indicator in description)
        insights['technical_sophistication'] = min(tech_score, 1.0)
        
        # Operational security indicators
        opsec_indicators = ['vpn', 'proxy', 'tor', 'encrypted', 'obfuscated', 'bulletproof']
        opsec_score = sum(0.12 for indicator in opsec_indicators if indicator in description)
        insights['operational_security'] = min(opsec_score, 1.0)
        
        # Persistence indicators
        persistence_indicators = ['persistent', 'reoccurring', 'scheduled', 'startup', 'service', 'registry']
        persistence_score = sum(0.15 for indicator in persistence_indicators if indicator in description)
        insights['persistence_level'] = min(persistence_score, 1.0)
        
        # Financial motivation
        financial_indicators = ['bitcoin', 'ransom', 'payment', 'extortion', 'financial', 'profit']
        if any(indicator in description for indicator in financial_indicators):
            insights['financial_motivation'] = True
        
        # Data targeting
        data_indicators = ['database', 'files', 'documents', 'credentials', 'financial', 'personal']
        if any(indicator in description for indicator in data_indicators):
            insights['data_targeting'] = True
        
        # Campaign indicators
        if any(ioc['type'] in ['hash', 'domain'] for ioc in iocs):
            insights['campaign_indicators'].append('Reused infrastructure')
        
        if 'campaign' in description or 'operation' in description:
            insights['campaign_indicators'].append('Organized operation')
        
        # Resource level assessment
        if insights['technical_sophistication'] > 0.7 and insights['operational_security'] > 0.6:
            insights['resource_level'] = 'STATE_SPONSORED'
        elif insights['technical_sophistication'] > 0.4:
            insights['resource_level'] = 'GROUP'
        
        # Attribution confidence
        if len(iocs) > 5 and insights['technical_sophistication'] > 0.5:
            insights['attribution_confidence'] = 'HIGH'
        elif len(iocs) > 2:
            insights['attribution_confidence'] = 'MEDIUM'
        
        return insights
    
    def _analyze_behavioral_patterns(self, evidence: Dict[str, Any]) -> List[str]:
        """Analyze enhanced behavioral patterns for criminal profiling"""
        patterns = []
        description = evidence.get('description', '').lower()
        
        # Working patterns with enhanced analysis
        if evidence.get('timestamp'):
            try:
                event_time = datetime.fromisoformat(evidence['timestamp'].replace('Z', '+00:00'))
                hour = event_time.hour
                weekday = event_time.weekday()
                
                if 9 <= hour <= 17 and weekday < 5:
                    patterns.append('Business hours operation - professional/organized threat')
                elif 18 <= hour <= 23:
                    patterns.append('Evening activity - dedicated attacker with possible day job')
                elif 0 <= hour <= 8:
                    patterns.append('Night operation - highly motivated or international team')
                
                if weekday >= 5:  # Weekend
                    patterns.append('Weekend activity - possible hacktivist or non-professional')
                    
            except:
                pass
        
        # Methodology patterns
        if 'automated' in description and 'mass' in description:
            patterns.append('Automated mass targeting - criminal for profit')
        elif 'manual' in description and 'targeted' in description:
            patterns.append('Manual targeted operation - advanced persistent threat')
        elif 'script' in description or 'toolkit' in description:
            patterns.append('Script/toolkit usage - intermediate skill level')
        
        # Scope and sophistication patterns
        if 'multiple stages' in description or 'campaign' in description:
            patterns.append('Multi-stage operation - organized criminal group')
        if 'zero-day' in description or '0day' in description:
            patterns.append('Zero-day exploitation - high-resource threat actor')
        
        return patterns
    
    def _assess_enhanced_skill_level(self, evidence: Dict[str, Any], iocs: List[Dict]) -> Dict[str, Any]:
        """Assess enhanced criminal skill level based on evidence"""
        skill_assessment = {
            'level': 'NOVICE',  # NOVICE, INTERMEDIATE, ADVANCED, EXPERT
            'score': 0.0,
            'strengths': [],
            'weaknesses': [],
            'learning_curve': 'FLAT'  # FLAT, MODERATE, STEEP
        }
        
        score = 0.0
        description = evidence.get('description', '').lower()
        
        # Technical capability indicators
        if any(ioc['type'] in ['cve', 'hash', 'registry_key'] for ioc in iocs):
            score += 0.3
            skill_assessment['strengths'].append('Technical capability')
        
        # Infrastructure complexity
        unique_ioc_types = len(set(ioc['type'] for ioc in iocs))
        if unique_ioc_types > 4:
            score += 0.25
            skill_assessment['strengths'].append('Infrastructure management')
        elif unique_ioc_types < 2:
            score -= 0.1
            skill_assessment['weaknesses'].append('Limited infrastructure')
        
        # Stealth and evasion capabilities
        stealth_indicators = ['evasion', 'bypass', 'undetected', 'stealth', 'obfuscated']
        stealth_count = sum(1 for indicator in stealth_indicators if indicator in description)
        if stealth_count > 2:
            score += 0.3
            skill_assessment['strengths'].append('Advanced anti-detection')
        elif stealth_count > 0:
            score += 0.15
            skill_assessment['strengths'].append('Basic evasion techniques')
        
        # Tool sophistication and development
        if 'custom' in description or 'developed' in description:
            score += 0.35
            skill_assessment['strengths'].append('Tool development capability')
            skill_assessment['learning_curve'] = 'STEEP'
        elif 'modified' in description or 'adapted' in description:
            score += 0.2
            skill_assessment['strengths'].append('Tool modification')
            skill_assessment['learning_curve'] = 'MODERATE'
        elif 'public' in description or 'available' in description:
            score += 0.1
            skill_assessment['weaknesses'].append('Relies on public tools')
            skill_assessment['learning_curve'] = 'FLAT'
        
        # Operational security awareness
        opsec_indicators = ['vpn', 'proxy', 'tor', 'encrypted', 'bulletproof']
        if any(indicator in description for indicator in opsec_indicators):
            score += 0.2
            skill_assessment['strengths'].append('Operational security awareness')
        
        # Determine skill level
        if score >= 0.8:
            skill_assessment['level'] = 'EXPERT'
        elif score >= 0.6:
            skill_assessment['level'] = 'ADVANCED'
        elif score >= 0.4:
            skill_assessment['level'] = 'INTERMEDIATE'
        else:
            skill_assessment['level'] = 'NOVICE'
        
        skill_assessment['score'] = round(score, 2)
        return skill_assessment
    
    def _analyze_infrastructure(self, evidence: Dict[str, Any], iocs: List[Dict]) -> Dict[str, Any]:
        """Analyze criminal infrastructure patterns"""
        infrastructure = {
            'complexity': 'LOW',
            'resilience': 'LOW',
            'scale': 'SMALL',
            'types': []
        }
        
        # Infrastructure complexity based on IOC diversity
        unique_types = len(set(ioc['type'] for ioc in iocs))
        if unique_types > 5:
            infrastructure['complexity'] = 'HIGH'
        elif unique_types > 3:
            infrastructure['complexity'] = 'MEDIUM'
        
        # Resilience indicators
        resilience_indicators = ['bulletproof', 'offshore', 'multiple', 'redundant']
        description = evidence.get('description', '').lower()
        if any(indicator in description for indicator in resilience_indicators):
            infrastructure['resilience'] = 'HIGH'
        elif any(ioc['type'] in ['domain', 'ip_address'] for ioc in iocs):
            infrastructure['resilience'] = 'MEDIUM'
        
        # Scale assessment
        ioc_count = len(iocs)
        if ioc_count > 10:
            infrastructure['scale'] = 'LARGE'
        elif ioc_count > 5:
            infrastructure['scale'] = 'MEDIUM'
        
        # Infrastructure types
        if any(ioc['type'] == 'domain' for ioc in iocs):
            infrastructure['types'].append('Domain Infrastructure')
        if any(ioc['type'] == 'ip_address' for ioc in iocs):
            infrastructure['types'].append('Server Infrastructure')
        if any(ioc['type'] in ['hash', 'registry_key'] for ioc in iocs):
            infrastructure['types'].append('Malware Infrastructure')
        
        return infrastructure
    
    def _analyze_operational_patterns(self, evidence: Dict[str, Any]) -> Dict[str, Any]:
        """Analyze operational patterns for criminal profiling"""
        patterns = {
            'frequency': 'SPORADIC',
            'consistency': 'LOW',
            'adaptation': 'STATIC',
            'coordination': 'INDIVIDUAL'
        }
        
        description = evidence.get('description', '').lower()
        
        # Frequency analysis
        if 'repeated' in description or 'multiple' in description:
            patterns['frequency'] = 'FREQUENT'
        elif 'ongoing' in description or 'continuous' in description:
            patterns['frequency'] = 'CONTINUOUS'
        
        # Consistency indicators
        if 'consistent' in description or 'pattern' in description:
            patterns['consistency'] = 'HIGH'
        elif 'varied' in description or 'changing' in description:
            patterns['consistency'] = 'MODERATE'
        
        # Adaptation capability
        if 'evolving' in description or 'adapting' in description:
            patterns['adaptation'] = 'DYNAMIC'
        elif 'modified' in description or 'updated' in description:
            patterns['adaptation'] = 'MODERATE'
        
        # Coordination level
        if 'coordinated' in description or 'team' in description:
            patterns['coordination'] = 'ORGANIZED'
        elif 'campaign' in description:
            patterns['coordination'] = 'COORDINATED'
        
        return patterns
    
    def _generate_summary_metrics(self, individual_analyses: List[Dict], profiler_analysis: Dict) -> Dict[str, Any]:
        """Generate summary metrics for batch analysis"""
        try:
            total_iocs = sum(len(analysis.get('iocs', [])) for analysis in individual_analyses)
            avg_risk = np.mean([analysis.get('risk_score', 0) for analysis in individual_analyses])
            avg_confidence = np.mean([analysis.get('confidence', 0) for analysis in individual_analyses])
            
            return {
                'total_evidence_analyzed': len(individual_analyses),
                'total_iocs_extracted': total_iocs,
                'average_risk_score': round(avg_risk, 2),
                'average_confidence': round(avg_confidence, 2),
                'profiler_confidence': profiler_analysis.get('confidence_score', 0),
                'threat_level': profiler_analysis.get('threat_level', 'UNKNOWN'),
                'skill_level': profiler_analysis.get('skill_level', 'UNKNOWN')
            }
        except Exception as e:
            logger.warning(f"[WARNING] Failed to generate summary metrics: {e}")
            return {
                'total_evidence_analyzed': len(individual_analyses),
                'total_iocs_extracted': 0,
                'average_risk_score': 0.0,
                'average_confidence': 0.0,
                'profiler_confidence': 0.0,
                'threat_level': 'UNKNOWN',
                'skill_level': 'UNKNOWN'
            }

# Global analyzer instance - FIXED: Use function instead of direct instantiation
def get_evidence_analyzer():
    """
    Factory function to get EvidenceAnalyzer instance
    This prevents instantiation issues during import
    """
    return EvidenceAnalyzer()

# Create instance only when needed
evidence_analyzer = None

def initialize_evidence_analyzer():
    """Initialize the evidence analyzer on demand"""
    global evidence_analyzer
    if evidence_analyzer is None:
        evidence_analyzer = EvidenceAnalyzer()
    return evidence_analyzer