import React, { useState, useEffect } from 'react';
import { FileText, AlertCircle, CheckCircle, Wand2, Download, Upload, Settings, Send, History, Search, Edit2, Trash2, Save, X } from 'lucide-react';
import { auth, db } from './firebase-config';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword,
  signOut 
} from 'firebase/auth';
import { 
  collection, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  getDocs, 
  query, 
  where,
  orderBy 
} from 'firebase/firestore';

// Mock database - OUTSIDE component so data persists
const mockFirebaseDB = {
  projects: {},
 
  saveProject: (userId, projectData) => {
    const id = Date.now().toString();
    const project = {
      id,
      userId,
      ...projectData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    mockFirebaseDB.projects[id] = project;
    console.log('Project saved:', id, project);
    return id;
  },
  
  updateProject: (projectId, projectData) => {
    if (mockFirebaseDB.projects[projectId]) {
      mockFirebaseDB.projects[projectId] = {
        ...mockFirebaseDB.projects[projectId],
        ...projectData,
        updatedAt: new Date().toISOString()
      };
      console.log('Project updated:', projectId);
    }
  },
  
  getProjects: (userId) => {
    const projects = Object.values(mockFirebaseDB.projects)
      .filter(p => p.userId === userId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    console.log('Getting projects for user:', userId, 'Found:', projects.length);
    return projects;
  },
  
  deleteProject: (projectId) => {
    delete mockFirebaseDB.projects[projectId];
    console.log('Project deleted:', projectId);
  },
  
  saveJiraConfig: (userId, config) => {
    mockFirebaseDB[`jira_${userId}`] = config;
  },
  
  getJiraConfig: (userId) => {
    return mockFirebaseDB[`jira_${userId}`] || null;
  }
};

export default function RequirementsConverter() {
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLogin, setIsLogin] = useState(true);
  const [authError, setAuthError] = useState('');
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  
  const [requirements, setRequirements] = useState('');
  const [userStories, setUserStories] = useState([]);
  const [fdd, setFdd] = useState(null);
  const [projectName, setProjectName] = useState('');
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const [editingStory, setEditingStory] = useState(null);
  const [activeTab, setActiveTab] = useState('input');
  
  // History/Projects
  const [savedProjects, setSavedProjects] = useState([]);
  const [currentProjectId, setCurrentProjectId] = useState(null);
  const [showHistory, setShowHistory] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Download menus
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);
  const [showFDDDownloadMenu, setShowFDDDownloadMenu] = useState(false);
  
  // JIRA
  const [jiraConfig, setJiraConfig] = useState({
    domain: '',
    email: '',
    apiToken: '',
    projectKey: ''
  });
  const [showJiraConfig, setShowJiraConfig] = useState(false);
  const [jiraConnected, setJiraConnected] = useState(false);
  const [jiraStatus, setJiraStatus] = useState('');
  const [creatingInJira, setCreatingInJira] = useState(false);

  useEffect(() => {
    if (user) {
      loadProjects();
      loadJiraConfig();
    }
  }, [user]);

  const handleSignIn = () => {
    setAuthError('');
    setIsAuthenticating(true);
    
    if (!email || !password) {
      setAuthError('Please enter both email and password');
      setIsAuthenticating(false);
      return;
    }
    
    setTimeout(() => {
      setUser({ uid: 'user123', email: email });
      setEmail('');
      setPassword('');
      setIsAuthenticating(false);
    }, 500);
  };

  const handleLogout = () => {
    setUser(null);
    setRequirements('');
    setUserStories([]);
    setFdd(null);
    setProjectName('');
    setSavedProjects([]);
    setCurrentProjectId(null);
  };

  const loadProjects = () => {
    if (!user) return;
    const projects = mockFirebaseDB.getProjects(user.uid);
    setSavedProjects(projects);
    console.log('Loaded projects:', projects.length);
  };

  const loadJiraConfig = () => {
    if (!user) return;
    const config = mockFirebaseDB.getJiraConfig(user.uid);
    if (config) {
      setJiraConfig(config);
      setJiraConnected(true);
    }
  };

  const saveProject = () => {
    console.log('saveProject called');
    console.log('User:', user);
    console.log('Project Name:', projectName);
    console.log('User Stories Length:', userStories.length);
    
    if (!user || !projectName.trim()) {
      setError('Please enter a project name');
      alert('Please enter a project name');
      console.log('Validation failed: No project name');
      return;
    }

    if (userStories.length === 0) {
      alert('Please generate user stories first');
      console.log('Validation failed: No user stories');
      return;
    }

    try {
      const projectData = {
        name: projectName,
        requirements,
        userStories,
        fdd
      };

      console.log('Saving project data:', projectData);

      if (currentProjectId) {
        mockFirebaseDB.updateProject(currentProjectId, projectData);
        setError('');
        alert('Project updated successfully!');
        console.log('Project updated:', currentProjectId);
      } else {
        const id = mockFirebaseDB.saveProject(user.uid, projectData);
        setCurrentProjectId(id);
        setError('');
        alert('Project saved successfully!');
        console.log('New project saved with ID:', id);
      }
      
      // Reload projects
      setTimeout(() => {
        loadProjects();
      }, 100);
    } catch (err) {
      console.error('Save error:', err);
      setError('Failed to save project: ' + err.message);
      alert('Failed to save project: ' + err.message);
    }
  };

  const loadProject = (project) => {
    setCurrentProjectId(project.id);
    setProjectName(project.name);
    setRequirements(project.requirements);
    setUserStories(project.userStories || []);
    setFdd(project.fdd);
    setShowHistory(false);
    setActiveTab('stories');
  };

  const deleteProject = (projectId) => {
    //if (!confirm('Are you sure you want to delete this project?')) return;
    
    try {
      mockFirebaseDB.deleteProject(projectId);
      loadProjects();
      if (currentProjectId === projectId) {
        setCurrentProjectId(null);
        setProjectName('');
        setRequirements('');
        setUserStories([]);
        setFdd(null);
      }
      alert('Project deleted successfully!');
    } catch (err) {
      setError('Failed to delete project: ' + err.message);
      alert('Failed to delete project: ' + err.message);
    }
  };

  const saveJiraConfigToDB = () => {
    if (!user) return;
    try {
      mockFirebaseDB.saveJiraConfig(user.uid, jiraConfig);
      setJiraConnected(true);
      alert('JIRA configuration saved!');
    } catch (err) {
      setJiraStatus('Failed to save JIRA config: ' + err.message);
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setError('');
    setFileName(file.name);

    const fileExtension = file.name.split('.').pop().toLowerCase();

    if (fileExtension === 'txt') {
      const reader = new FileReader();
      reader.onload = (event) => {
        setRequirements(event.target.result);
      };
      reader.readAsText(file);
    } else if (fileExtension === 'docx' || fileExtension === 'doc') {
      const reader = new FileReader();
      reader.onload = (event) => {
        setRequirements(event.target.result);
        setError('Note: DOCX parsing requires mammoth.js library in production');
      };
      reader.readAsText(file);
    } else if (fileExtension === 'xlsx' || fileExtension === 'xls') {
      setError('Note: Excel parsing requires xlsx library in production. Please enter requirements manually.');
    } else {
      setError('Unsupported file format. Please upload .txt files or enter requirements manually.');
    }
  };

  const generateDocuments = () => {
    if (!requirements.trim()) {
      setError('Please enter requirements or upload a document first');
      alert('Please enter requirements first');
      return;
    }

    const reqLines = requirements.split('\n').filter(line => line.trim());
    const stories = reqLines.map((req, idx) => {
      const trimmedReq = req.trim();
      return {
        id: `US-${String(idx + 1).padStart(3, '0')}`,
        title: trimmedReq.substring(0, 50) + (trimmedReq.length > 50 ? '...' : ''),
        userStory: `As a user, I want ${trimmedReq.toLowerCase()}, so that I can achieve my business objectives.`,
        acceptanceCriteria: [
          `Given the system is operational, when I ${trimmedReq.toLowerCase()}, then the system should respond appropriately`,
          'Given valid inputs, when the action is performed, then the expected outcome is achieved',
          'Given the feature is implemented, when tested, then all edge cases are handled'
        ],
        priority: idx < reqLines.length / 3 ? 'High' : idx < (2 * reqLines.length) / 3 ? 'Medium' : 'Low',
        storyPoints: Math.floor(Math.random() * 5) + 3
      };
    });

    setUserStories(stories);

    // Generate FDD
    const fddContent = {
      projectName: projectName || 'Requirements Implementation Project',
      version: '1.0',
      date: new Date().toLocaleDateString(),
      sections: {
        introduction: {
          purpose: 'This document describes the functional requirements and design specifications for implementing the stated business requirements.',
          scope: 'The scope includes all features and functionalities derived from the business requirements provided.',
          audience: 'Business Analysts, Developers, QA Engineers, and Project Stakeholders'
        },
        businessRequirements: requirements,
        functionalRequirements: stories.map(s => `${s.id}: ${s.title}`).join('\n'),
        useCases: stories.slice(0, 3).map((s, idx) => ({
          id: `UC-${String(idx + 1).padStart(2, '0')}`,
          name: s.title,
          actor: 'End User',
          precondition: 'User is authenticated and has appropriate permissions',
          mainFlow: [
            'User navigates to the feature',
            'User initiates the action',
            'System processes the request',
            'System displays confirmation',
            'Use case ends'
          ],
          postcondition: 'Action is completed successfully'
        })),
        dataRequirements: {
          entities: ['User', 'Request', 'Response', 'Audit Log'],
          attributes: 'Each entity will have standard attributes including ID, timestamps, status, and relevant business data'
        },
        nonFunctionalRequirements: {
          performance: 'System should respond within 2 seconds for 95% of requests',
          security: 'All data must be encrypted in transit and at rest',
          scalability: 'System should support up to 10,000 concurrent users',
          availability: 'System should maintain 99.9% uptime'
        },
        assumptions: [
          'Users have access to required infrastructure',
          'All integrations are available and functional',
          'Business rules are clearly defined'
        ],
        dependencies: [
          'Third-party authentication system',
          'Database infrastructure',
          'Network connectivity'
        ]
      }
    };

    setFdd(fddContent);
    setActiveTab('stories');
    setError('');
  };

  const testJiraConnection = () => {
    if (!jiraConfig.domain || !jiraConfig.email || !jiraConfig.apiToken) {
      setJiraStatus('Please fill in all JIRA configuration fields');
      return;
    }

    setJiraStatus('Testing connection...');
    
    // Simulate connection test
    setTimeout(() => {
      setJiraConnected(true);
      setJiraStatus('✓ Connected to JIRA successfully!');
    }, 1000);
  };

  const createStoriesInJira = () => {
    if (!jiraConnected) {
      setJiraStatus('Please connect to JIRA first');
      return;
    }

    if (!jiraConfig.projectKey) {
      setJiraStatus('Please enter a JIRA project key');
      return;
    }

    setCreatingInJira(true);
    setJiraStatus('Creating user stories in JIRA...');
    
    // Simulate creation
    setTimeout(() => {
      setJiraStatus(`✓ Created ${userStories.length} user stories in JIRA!`);
      setCreatingInJira(false);
    }, 2000);
  };

  const updateStory = (storyId, field, value) => {
    setUserStories(stories => 
      stories.map(s => 
        s.id === storyId ? { ...s, [field]: value } : s
      )
    );
  };

  const downloadUserStories = (format = 'csv') => {
    if (userStories.length === 0) {
      alert('No user stories to download');
      return;
    }

    if (format === 'csv') {
      const headers = ['User Story ID', 'Title', 'User Story', 'Acceptance Criteria', 'Priority', 'Story Points'];
      const csvRows = [headers.join(',')];
      
      userStories.forEach(s => {
        const row = [
          s.id,
          `"${s.title.replace(/"/g, '""')}"`,
          `"${s.userStory.replace(/"/g, '""')}"`,
          `"${s.acceptanceCriteria.join('; ').replace(/"/g, '""')}"`,
          s.priority,
          s.storyPoints
        ];
        csvRows.push(row.join(','));
      });
      
      const csvContent = csvRows.join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'user-stories.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } else if (format === 'txt') {
      const content = userStories.map(s => 
        `${s.id}: ${s.title}\n\nUser Story:\n${s.userStory}\n\nAcceptance Criteria:\n${s.acceptanceCriteria.map((ac, i) => `${i + 1}. ${ac}`).join('\n')}\n\nPriority: ${s.priority}\nStory Points: ${s.storyPoints}\n\n${'='.repeat(80)}\n\n`
      ).join('');
      
      const blob = new Blob([content], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'user-stories.txt';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
    
    setShowDownloadMenu(false);
  };

  const downloadFDD = (format = 'txt') => {
    if (!fdd) {
      alert('No FDD to download');
      return;
    }
    
    let content = `FUNCTIONAL DESIGN DOCUMENT\n${'='.repeat(80)}\n\n`;
    content += `Project: ${fdd.projectName}\nVersion: ${fdd.version}\nDate: ${fdd.date}\n\n`;
    content += `${'='.repeat(80)}\n\n`;
    
    content += `1. INTRODUCTION\n\n`;
    content += `1.1 Purpose\n${fdd.sections.introduction.purpose}\n\n`;
    content += `1.2 Scope\n${fdd.sections.introduction.scope}\n\n`;
    content += `1.3 Audience\n${fdd.sections.introduction.audience}\n\n`;
    
    content += `2. BUSINESS REQUIREMENTS\n\n${fdd.sections.businessRequirements}\n\n`;
    
    content += `3. FUNCTIONAL REQUIREMENTS\n\n${fdd.sections.functionalRequirements}\n\n`;
    
    content += `4. USE CASES\n\n`;
    fdd.sections.useCases.forEach(uc => {
      content += `${uc.id}: ${uc.name}\n`;
      content += `Actor: ${uc.actor}\n`;
      content += `Precondition: ${uc.precondition}\n`;
      content += `Main Flow:\n${uc.mainFlow.map((step, i) => `  ${i + 1}. ${step}`).join('\n')}\n`;
      content += `Postcondition: ${uc.postcondition}\n\n`;
    });
    
    content += `5. DATA REQUIREMENTS\n\n`;
    content += `Entities: ${fdd.sections.dataRequirements.entities.join(', ')}\n`;
    content += `${fdd.sections.dataRequirements.attributes}\n\n`;
    
    content += `6. NON-FUNCTIONAL REQUIREMENTS\n\n`;
    content += `6.1 Performance\n${fdd.sections.nonFunctionalRequirements.performance}\n\n`;
    content += `6.2 Security\n${fdd.sections.nonFunctionalRequirements.security}\n\n`;
    content += `6.3 Scalability\n${fdd.sections.nonFunctionalRequirements.scalability}\n\n`;
    content += `6.4 Availability\n${fdd.sections.nonFunctionalRequirements.availability}\n\n`;
    
    content += `7. ASSUMPTIONS\n\n${fdd.sections.assumptions.map((a, i) => `${i + 1}. ${a}`).join('\n')}\n\n`;
    content += `8. DEPENDENCIES\n\n${fdd.sections.dependencies.map((d, i) => `${i + 1}. ${d}`).join('\n')}\n`;
    
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'functional-design-document.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    setShowFDDDownloadMenu(false);
  };

  const filteredProjects = savedProjects.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.requirements.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Login Screen
  if (!user) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        fontFamily: 'system-ui, -apple-system, sans-serif'
      }}>
        <div style={{
          background: 'white',
          borderRadius: '16px',
          boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
          padding: '40px',
          width: '100%',
          maxWidth: '420px'
        }}>
          <div style={{ textAlign: 'center', marginBottom: '30px' }}>
            <div style={{
              width: '80px',
              height: '80px',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 20px'
            }}>
              <FileText size={40} color="white" />
            </div>
            <h1 style={{ 
              fontSize: '28px', 
              fontWeight: 'bold', 
              color: '#1a202c',
              margin: '0 0 10px 0'
            }}>
              Welcome Back
            </h1>
            <p style={{ color: '#718096', fontSize: '14px', margin: 0 }}>
              Sign in to continue to your projects
            </p>
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ 
              display: 'block', 
              fontSize: '14px', 
              fontWeight: '600', 
              color: '#2d3748',
              marginBottom: '8px' 
            }}>
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyPress={(e) => {
                if (e.key === 'Enter') {
                  handleSignIn();
                }
              }}
              placeholder="you@example.com"
              style={{
                width: '100%',
                padding: '12px 16px',
                border: '2px solid #e2e8f0',
                borderRadius: '8px',
                fontSize: '16px',
                outline: 'none',
                transition: 'border 0.2s',
                boxSizing: 'border-box'
              }}
              onFocus={(e) => e.target.style.borderColor = '#667eea'}
              onBlur={(e) => e.target.style.borderColor = '#e2e8f0'}
            />
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ 
              display: 'block', 
              fontSize: '14px', 
              fontWeight: '600', 
              color: '#2d3748',
              marginBottom: '8px' 
            }}>
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyPress={(e) => {
                if (e.key === 'Enter') {
                  handleSignIn();
                }
              }}
              placeholder="Enter your password"
              style={{
                width: '100%',
                padding: '12px 16px',
                border: '2px solid #e2e8f0',
                borderRadius: '8px',
                fontSize: '16px',
                outline: 'none',
                transition: 'border 0.2s',
                boxSizing: 'border-box'
              }}
              onFocus={(e) => e.target.style.borderColor = '#667eea'}
              onBlur={(e) => e.target.style.borderColor = '#e2e8f0'}
            />
          </div>

          {authError && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '12px',
              background: '#fed7d7',
              border: '1px solid #fc8181',
              borderRadius: '8px',
              marginBottom: '20px'
            }}>
              <AlertCircle size={20} color="#c53030" />
              <span style={{ color: '#c53030', fontSize: '14px' }}>{authError}</span>
            </div>
          )}

          <button
            onClick={handleSignIn}
            disabled={isAuthenticating}
            style={{
              width: '100%',
              padding: '14px',
              background: isAuthenticating 
                ? '#cbd5e0' 
                : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '16px',
              fontWeight: '600',
              cursor: isAuthenticating ? 'not-allowed' : 'pointer',
              transition: 'transform 0.1s',
              boxShadow: '0 4px 12px rgba(102, 126, 234, 0.4)'
            }}
            onMouseDown={(e) => {
              if (!isAuthenticating) {
                e.currentTarget.style.transform = 'scale(0.98)';
              }
            }}
            onMouseUp={(e) => {
              e.currentTarget.style.transform = 'scale(1)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'scale(1)';
            }}
          >
            {isAuthenticating ? 'Signing In...' : 'Sign In'}
          </button>

          <div style={{ 
            textAlign: 'center', 
            marginTop: '20px',
            paddingTop: '20px',
            borderTop: '1px solid #e2e8f0'
          }}>
            <button
              onClick={() => setIsLogin(!isLogin)}
              style={{
                background: 'none',
                border: 'none',
                color: '#667eea',
                fontSize: '14px',
                cursor: 'pointer',
                textDecoration: 'underline'
              }}
            >
              {isLogin ? "Don't have an account? Sign Up" : "Already have an account? Sign In"}
            </button>
          </div>

          <div style={{
            marginTop: '20px',
            padding: '12px',
            background: '#fef5e7',
            borderRadius: '8px',
            fontSize: '12px',
            color: '#7c6d3f',
            textAlign: 'center'
          }}>
            💡 <strong>Test Mode:</strong> Use any email and password
          </div>
        </div>
      </div>
    );
  }

  // Main App (After Login)
  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      padding: '20px',
      fontFamily: 'system-ui, -apple-system, sans-serif'
    }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        <div style={{
          background: 'white',
          borderRadius: '16px',
          boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
          overflow: 'hidden'
        }}>
          {/* Header */}
          <div style={{
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            padding: '30px',
            color: 'white'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '20px' }}>
              <div>
                <h1 style={{ 
                  fontSize: '32px', 
                  fontWeight: 'bold', 
                  margin: '0 0 10px 0',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '15px'
                }}>
                  <FileText size={36} />
                  Requirements Converter
                </h1>
                <p style={{ margin: 0, opacity: 0.9, fontSize: '16px' }}>
                  Transform requirements into user stories instantly
                </p>
              </div>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <button
                  onClick={() => setShowHistory(!showHistory)}
                  style={{
                    background: 'rgba(255,255,255,0.2)',
                    border: 'none',
                    color: 'white',
                    padding: '8px 16px',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '14px',
                    fontWeight: '500',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <History size={18} />
                  History
                </button>
                <div style={{ textAlign: 'right' }}>
                  <p style={{ margin: '0 0 5px 0', fontSize: '14px', opacity: 0.9 }}>
                    {user.email}
                  </p>
                  <button
                    onClick={handleLogout}
                    style={{
                      background: 'rgba(255,255,255,0.2)',
                      border: 'none',
                      color: 'white',
                      padding: '6px 12px',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontSize: '12px',
                      fontWeight: '500'
                    }}
                  >
                    Logout
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* History Sidebar */}
          {showHistory && (
            <div style={{
              background: '#f7fafc',
              borderBottom: '1px solid #e2e8f0',
              padding: '20px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                <h3 style={{ fontSize: '18px', fontWeight: 'bold', color: '#2d3748', margin: 0 }}>
                  Saved Projects
                </h3>
                <button
                  onClick={() => setShowHistory(false)}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: '5px'
                  }}
                >
                  <X size={20} color="#718096" />
                </button>
              </div>

              <div style={{ marginBottom: '15px' }}>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    placeholder="Search projects..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px 10px 10px 40px',
                      border: '2px solid #e2e8f0',
                      borderRadius: '8px',
                      fontSize: '14px',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                  <Search size={18} color="#718096" style={{ position: 'absolute', left: '12px', top: '12px' }} />
                </div>
              </div>

              <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                {filteredProjects.length === 0 ? (
                  <p style={{ color: '#718096', textAlign: 'center', padding: '20px' }}>
                    No projects found
                  </p>
                ) : (
                  filteredProjects.map(project => (
                    <div key={project.id} style={{
                      background: 'white',
                      padding: '15px',
                      borderRadius: '8px',
                      border: '1px solid #e2e8f0',
                      marginBottom: '10px'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                        <div 
                          onClick={() => loadProject(project)}
                          style={{ flex: 1, cursor: 'pointer' }}
                        >
                          <h4 style={{ fontSize: '16px', fontWeight: '600', color: '#2d3748', margin: '0 0 5px 0' }}>
                            {project.name}
                          </h4>
                          <p style={{ fontSize: '12px', color: '#718096', margin: 0 }}>
                            {new Date(project.createdAt).toLocaleDateString()} • {project.userStories?.length || 0} stories
                          </p>
                        </div>
                        <button
                          onClick={() => deleteProject(project.id)}
                          style={{
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            padding: '5px'
                          }}
                        >
                          <Trash2 size={16} color="#e53e3e" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Tabs */}
          <div style={{
            display: 'flex',
            borderBottom: '2px solid #e2e8f0',
            background: '#f7fafc'
          }}>
            <button
              onClick={() => setActiveTab('input')}
              style={{
                padding: '15px 30px',
                background: activeTab === 'input' ? 'white' : 'transparent',
                border: 'none',
                borderBottom: activeTab === 'input' ? '3px solid #667eea' : 'none',
                color: activeTab === 'input' ? '#667eea' : '#718096',
                fontWeight: '600',
                cursor: 'pointer',
                fontSize: '15px'
              }}
            >
              Requirements Input
            </button>
            <button
              onClick={() => setActiveTab('stories')}
              disabled={userStories.length === 0}
              style={{
                padding: '15px 30px',
                background: activeTab === 'stories' ? 'white' : 'transparent',
                border: 'none',
                borderBottom: activeTab === 'stories' ? '3px solid #667eea' : 'none',
                color: activeTab === 'stories' ? '#667eea' : '#718096',
                fontWeight: '600',
                cursor: userStories.length > 0 ? 'pointer' : 'not-allowed',
                opacity: userStories.length > 0 ? 1 : 0.5,
                fontSize: '15px'
              }}
            >
              User Stories ({userStories.length})
            </button>
            <button
              onClick={() => setActiveTab('fdd')}
              disabled={!fdd}
              style={{
                padding: '15px 30px',
                background: activeTab === 'fdd' ? 'white' : 'transparent',
                border: 'none',
                borderBottom: activeTab === 'fdd' ? '3px solid #667eea' : 'none',
                color: activeTab === 'fdd' ? '#667eea' : '#718096',
                fontWeight: '600',
                cursor: fdd ? 'pointer' : 'not-allowed',
                opacity: fdd ? 1 : 0.5,
                fontSize: '15px'
              }}
            >
              Functional Design Document
            </button>
          </div>

          {/* Content */}
          <div style={{ padding: '40px' }}>
            {activeTab === 'input' && (
              <div style={{ maxWidth: '800px', margin: '0 auto' }}>
                
                <div style={{ marginBottom: '30px' }}>
                  <label style={{ 
                    display: 'block', 
                    fontSize: '16px', 
                    fontWeight: '600', 
                    color: '#2d3748',
                    marginBottom: '10px' 
                  }}>
                    Project Name
                  </label>
                  <input
                    type="text"
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    placeholder="Enter your project name..."
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      border: '2px solid #e2e8f0',
                      borderRadius: '8px',
                      fontSize: '16px',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                <div style={{ marginBottom: '30px' }}>
                  <label style={{ 
                    display: 'block', 
                    fontSize: '16px', 
                    fontWeight: '600', 
                    color: '#2d3748',
                    marginBottom: '10px' 
                  }}>
                    Upload Requirements Document
                  </label>
                  <div style={{ marginBottom: '15px' }}>
                    <label style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '12px 20px',
                      background: '#667eea',
                      color: 'white',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      fontWeight: '500',
                      fontSize: '14px'
                    }}>
                      <Upload size={20} />
                      Choose File
                      <input
                        type="file"
                        accept=".txt,.doc,.docx,.xls,.xlsx"
                        onChange={handleFileUpload}
                        style={{ display: 'none' }}
                      />
                    </label>
                    <span style={{ marginLeft: '15px', fontSize: '14px', color: '#718096' }}>
                      Supports: .txt, .doc, .docx, .xls, .xlsx
                    </span>
                  </div>
                  {fileName && (
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '10px',
                      background: '#c6f6d5',
                      border: '1px solid #9ae6b4',
                      borderRadius: '8px',
                      fontSize: '14px',
                      color: '#22543d'
                    }}>
                      <CheckCircle size={16} />
                      <span>Loaded: {fileName}</span>
                    </div>
                  )}
                  {error && (
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '10px',
                      background: '#fed7d7',
                      border: '1px solid #fc8181',
                      borderRadius: '8px',
                      marginTop: '10px',
                      fontSize: '14px',
                      color: '#c53030'
                    }}>
                      <AlertCircle size={16} />
                      <span>{error}</span>
                    </div>
                  )}
                </div>

                <div style={{
                  textAlign: 'center',
                  margin: '30px 0',
                  position: 'relative'
                }}>
                  <div style={{
                    position: 'absolute',
                    top: '50%',
                    left: 0,
                    right: 0,
                    height: '1px',
                    background: '#e2e8f0'
                  }}></div>
                  <span style={{
                    position: 'relative',
                    background: 'white',
                    padding: '0 15px',
                    color: '#718096',
                    fontSize: '14px'
                  }}>
                    OR
                  </span>
                </div>

                <div style={{ marginBottom: '30px' }}>
                  <label style={{ 
                    display: 'block', 
                    fontSize: '16px', 
                    fontWeight: '600', 
                    color: '#2d3748',
                    marginBottom: '10px' 
                  }}>
                    Enter Requirements (one per line)
                  </label>
                  <textarea
                    value={requirements}
                    onChange={(e) => setRequirements(e.target.value)}
                    placeholder="Example:&#10;User should be able to login with email&#10;System should send notifications&#10;Admin can view all activities&#10;Export reports to PDF"
                    style={{
                      width: '100%',
                      height: '250px',
                      padding: '16px',
                      border: '2px solid #e2e8f0',
                      borderRadius: '8px',
                      fontSize: '15px',
                      fontFamily: 'monospace',
                      resize: 'vertical',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                <div style={{ display: 'flex', gap: '15px' }}>
                  <button
                    onClick={generateDocuments}
                    disabled={!requirements.trim()}
                    style={{
                      flex: 1,
                      padding: '16px',
                      background: requirements.trim() 
                        ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' 
                        : '#cbd5e0',
                      color: 'white',
                      border: 'none',
                      borderRadius: '8px',
                      fontSize: '16px',
                      fontWeight: '600',
                      cursor: requirements.trim() ? 'pointer' : 'not-allowed',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '10px'
                    }}
                  >
                    <Wand2 size={20} />
                    Generate User Stories & FDD
                  </button>
                  
                  <button
                    onClick={() => {
                      console.log('Save button clicked in Input tab');
                      saveProject();
                    }}
                    disabled={!projectName.trim() || userStories.length === 0}
                    style={{
                      padding: '16px 24px',
                      background: (projectName.trim() && userStories.length > 0) ? '#48bb78' : '#cbd5e0',
                      color: 'white',
                      border: 'none',
                      borderRadius: '8px',
                      fontSize: '16px',
                      fontWeight: '600',
                      cursor: (projectName.trim() && userStories.length > 0) ? 'pointer' : 'not-allowed',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}
                  >
                    <Save size={20} />
                    Save
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'stories' && userStories.length > 0 && (
              <div style={{ maxWidth: '900px', margin: '0 auto' }}>
                <div style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center',
                  marginBottom: '30px',
                  flexWrap: 'wrap',
                  gap: '15px'
                }}>
                  <h2 style={{ 
                    fontSize: '28px', 
                    fontWeight: 'bold', 
                    color: '#2d3748',
                    margin: 0
                  }}>
                    Generated Stories ({userStories.length})
                  </h2>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                      onClick={() => {
                        console.log('Save button clicked in Stories tab');
                        saveProject();
                      }}
                      disabled={!projectName.trim()}
                      style={{
                        padding: '10px 20px',
                        background: projectName.trim() ? '#48bb78' : '#cbd5e0',
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        fontSize: '14px',
                        fontWeight: '600',
                        cursor: projectName.trim() ? 'pointer' : 'not-allowed',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                      }}
                    >
                      <Save size={18} />
                      Save
                    </button>
                    <button
                      onClick={() => setShowJiraConfig(!showJiraConfig)}
                      style={{
                        padding: '10px 20px',
                        background: '#9f7aea',
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        fontSize: '14px',
                        fontWeight: '600',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                      }}
                    >
                      <Settings size={18} />
                      JIRA
                    </button>
                    <div style={{ position: 'relative' }}>
                      <button
                        onClick={() => setShowDownloadMenu(!showDownloadMenu)}
                        style={{
                          padding: '10px 20px',
                          background: '#667eea',
                          color: 'white',
                          border: 'none',
                          borderRadius: '8px',
                          fontSize: '14px',
                          fontWeight: '600',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px'
                        }}
                      >
                        <Download size={18} />
                        Download
                      </button>
                      {showDownloadMenu && (
                        <div style={{
                          position: 'absolute',
                          right: 0,
                          top: '45px',
                          background: 'white',
                          border: '1px solid #e2e8f0',
                          borderRadius: '8px',
                          boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
                          zIndex: 10,
                          minWidth: '180px'
                        }}>
                          <button
                            onClick={() => downloadUserStories('csv')}
                            style={{
                              width: '100%',
                              padding: '12px 20px',
                              background: 'none',
                              border: 'none',
                              textAlign: 'left',
                              cursor: 'pointer',
                              fontSize: '14px',
                              color: '#2d3748',
                              borderBottom: '1px solid #e2e8f0'
                            }}
                            onMouseOver={(e) => e.currentTarget.style.background = '#f7fafc'}
                            onMouseOut={(e) => e.currentTarget.style.background = 'none'}
                          >
                            Download as CSV
                          </button>
                          <button
                            onClick={() => downloadUserStories('txt')}
                            style={{
                              width: '100%',
                              padding: '12px 20px',
                              background: 'none',
                              border: 'none',
                              textAlign: 'left',
                              cursor: 'pointer',
                              fontSize: '14px',
                              color: '#2d3748'
                            }}
                            onMouseOver={(e) => e.currentTarget.style.background = '#f7fafc'}
                            onMouseOut={(e) => e.currentTarget.style.background = 'none'}
                          >
                            Download as TXT
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* JIRA Config Panel */}
                {showJiraConfig && (
                  <div style={{
                    background: '#faf5ff',
                    border: '2px solid #d6bcfa',
                    borderRadius: '12px',
                    padding: '25px',
                    marginBottom: '30px'
                  }}>
                    <h3 style={{
                      fontSize: '20px',
                      fontWeight: 'bold',
                      color: '#553c9a',
                      margin: '0 0 20px 0',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px'
                    }}>
                      <Settings size={22} />
                      JIRA Configuration
                    </h3>
                    
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                      gap: '15px',
                      marginBottom: '20px'
                    }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#2d3748', marginBottom: '6px' }}>
                          JIRA Domain
                        </label>
                        <input
                          type="text"
                          placeholder="yourcompany.atlassian.net"
                          value={jiraConfig.domain}
                          onChange={(e) => setJiraConfig({...jiraConfig, domain: e.target.value})}
                          style={{
                            width: '100%',
                            padding: '10px',
                            border: '2px solid #e2e8f0',
                            borderRadius: '6px',
                            fontSize: '14px',
                            outline: 'none',
                            boxSizing: 'border-box'
                          }}
                        />
                      </div>
                      
                      <div>
                        <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#2d3748', marginBottom: '6px' }}>
                          Email
                        </label>
                        <input
                          type="email"
                          placeholder="your.email@company.com"
                          value={jiraConfig.email}
                          onChange={(e) => setJiraConfig({...jiraConfig, email: e.target.value})}
                          style={{
                            width: '100%',
                            padding: '10px',
                            border: '2px solid #e2e8f0',
                            borderRadius: '6px',
                            fontSize: '14px',
                            outline: 'none',
                            boxSizing: 'border-box'
                          }}
                        />
                      </div>
                      
                      <div>
                        <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#2d3748', marginBottom: '6px' }}>
                          API Token
                        </label>
                        <input
                          type="password"
                          placeholder="Your JIRA API token"
                          value={jiraConfig.apiToken}
                          onChange={(e) => setJiraConfig({...jiraConfig, apiToken: e.target.value})}
                          style={{
                            width: '100%',
                            padding: '10px',
                            border: '2px solid #e2e8f0',
                            borderRadius: '6px',
                            fontSize: '14px',
                            outline: 'none',
                            boxSizing: 'border-box'
                          }}
                        />
                      </div>
                      
                      <div>
                        <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: '#2d3748', marginBottom: '6px' }}>
                          Project Key
                        </label>
                        <input
                          type="text"
                          placeholder="e.g., PROJ"
                          value={jiraConfig.projectKey}
                          onChange={(e) => setJiraConfig({...jiraConfig, projectKey: e.target.value.toUpperCase()})}
                          style={{
                            width: '100%',
                            padding: '10px',
                            border: '2px solid #e2e8f0',
                            borderRadius: '6px',
                            fontSize: '14px',
                            outline: 'none',
                            boxSizing: 'border-box'
                          }}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                      <button
                        onClick={testJiraConnection}
                        style={{
                          padding: '10px 20px',
                          background: '#9f7aea',
                          color: 'white',
                          border: 'none',
                          borderRadius: '6px',
                          fontSize: '14px',
                          fontWeight: '600',
                          cursor: 'pointer'
                        }}
                      >
                        Test Connection
                      </button>
                      
                      <button
                        onClick={createStoriesInJira}
                        disabled={!jiraConnected || creatingInJira}
                        style={{
                          padding: '10px 20px',
                          background: (jiraConnected && !creatingInJira) ? '#5a67d8' : '#cbd5e0',
                          color: 'white',
                          border: 'none',
                          borderRadius: '6px',
                          fontSize: '14px',
                          fontWeight: '600',
                          cursor: (jiraConnected && !creatingInJira) ? 'pointer' : 'not-allowed',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px'
                        }}
                      >
                        <Send size={16} />
                        {creatingInJira ? 'Creating...' : 'Create in JIRA'}
                      </button>

                      <button
                        onClick={saveJiraConfigToDB}
                        style={{
                          padding: '10px 20px',
                          background: '#48bb78',
                          color: 'white',
                          border: 'none',
                          borderRadius: '6px',
                          fontSize: '14px',
                          fontWeight: '600',
                          cursor: 'pointer'
                        }}
                      >
                        Save Config
                      </button>
                    </div>

                    {jiraStatus && (
                      <div style={{
                        marginTop: '15px',
                        padding: '12px',
                        background: jiraStatus.includes('✓') ? '#c6f6d5' : 
                                  jiraStatus.includes('Error') ? '#fed7d7' : '#bee3f8',
                        border: `1px solid ${jiraStatus.includes('✓') ? '#9ae6b4' : 
                                            jiraStatus.includes('Error') ? '#fc8181' : '#90cdf4'}`,
                        borderRadius: '6px',
                        fontSize: '14px',
                        color: jiraStatus.includes('✓') ? '#22543d' : 
                              jiraStatus.includes('Error') ? '#c53030' : '#2c5282',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                      }}>
                        {jiraStatus.includes('✓') ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
                        <span>{jiraStatus}</span>
                      </div>
                    )}

                    <div style={{
                      marginTop: '15px',
                      padding: '12px',
                      background: '#edf2f7',
                      borderRadius: '6px',
                      fontSize: '12px',
                      color: '#4a5568'
                    }}>
                      <strong>How to get your API token:</strong> Go to JIRA → Profile → Security → Create API token
                    </div>
                  </div>
                )}

                {/* User Stories List */}
                <div style={{ 
                  background: '#f7fafc',
                  borderRadius: '12px',
                  padding: '20px'
                }}>
                  {userStories.map((story, index) => (
                    <div key={story.id} style={{
                      background: 'white',
                      border: '2px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '20px',
                      marginBottom: index < userStories.length - 1 ? '15px' : 0
                    }}>
                      <div style={{ 
                        display: 'flex', 
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: '12px'
                      }}>
                        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                          <span style={{
                            background: '#667eea',
                            color: 'white',
                            padding: '4px 12px',
                            borderRadius: '6px',
                            fontSize: '13px',
                            fontWeight: '600'
                          }}>
                            {story.id}
                          </span>
                          <span style={{
                            background: story.priority === 'High' ? '#fc8181' : 
                                       story.priority === 'Medium' ? '#f6ad55' : '#68d391',
                            color: 'white',
                            padding: '4px 12px',
                            borderRadius: '6px',
                            fontSize: '13px',
                            fontWeight: '600'
                          }}>
                            {story.priority}
                          </span>
                          <button
                            onClick={() => setEditingStory(editingStory === story.id ? null : story.id)}
                            style={{
                              background: 'none',
                              border: 'none',
                              cursor: 'pointer',
                              padding: '4px'
                            }}
                          >
                            <Edit2 size={16} color="#667eea" />
                          </button>
                        </div>
                        <span style={{ 
                          fontSize: '14px', 
                          fontWeight: '600',
                          color: '#718096'
                        }}>
                          {story.storyPoints} SP
                        </span>
                      </div>
                      
                      {editingStory === story.id ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                          <input
                            type="text"
                            value={story.title}
                            onChange={(e) => updateStory(story.id, 'title', e.target.value)}
                            style={{
                              width: '100%',
                              padding: '10px',
                              border: '2px solid #e2e8f0',
                              borderRadius: '6px',
                              fontSize: '14px',
                              boxSizing: 'border-box'
                            }}
                          />
                          <textarea
                            value={story.userStory}
                            onChange={(e) => updateStory(story.id, 'userStory', e.target.value)}
                            style={{
                              width: '100%',
                              padding: '10px',
                              border: '2px solid #e2e8f0',
                              borderRadius: '6px',
                              fontSize: '14px',
                              resize: 'vertical',
                              minHeight: '80px',
                              boxSizing: 'border-box'
                            }}
                          />
                          <button
                            onClick={() => setEditingStory(null)}
                            style={{
                              alignSelf: 'flex-start',
                              padding: '8px 16px',
                              background: '#667eea',
                              color: 'white',
                              border: 'none',
                              borderRadius: '6px',
                              fontSize: '14px',
                              cursor: 'pointer'
                            }}
                          >
                            Done Editing
                          </button>
                        </div>
                      ) : (
                        <>
                          <h3 style={{ 
                            fontSize: '18px', 
                            fontWeight: '600', 
                            color: '#2d3748',
                            margin: '0 0 12px 0'
                          }}>
                            {story.title}
                          </h3>
                          
                          <div style={{
                            background: '#edf2f7',
                            padding: '12px',
                            borderRadius: '8px',
                            marginBottom: '12px'
                          }}>
                            <p style={{ 
                              margin: 0,
                              fontSize: '15px',
                              color: '#4a5568',
                              fontStyle: 'italic',
                              lineHeight: '1.6'
                            }}>
                              {story.userStory}
                            </p>
                          </div>
                          
                          <div>
                            <p style={{ 
                              fontSize: '14px', 
                              fontWeight: '600',
                              color: '#2d3748',
                              margin: '0 0 8px 0'
                            }}>
                              Acceptance Criteria:
                            </p>
                            <ul style={{ 
                              margin: 0,
                              paddingLeft: '20px',
                              listStyle: 'disc'
                            }}>
                              {story.acceptanceCriteria.map((ac, i) => (
                                <li key={i} style={{ 
                                  fontSize: '14px',
                                  color: '#4a5568',
                                  marginBottom: '6px',
                                  lineHeight: '1.5'
                                }}>
                                  {ac}
                                </li>
                              ))}
                            </ul>
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'fdd' && fdd && (
              <div style={{ maxWidth: '900px', margin: '0 auto' }}>
                <div style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center',
                  marginBottom: '30px'
                }}>
                  <h2 style={{ 
                    fontSize: '28px', 
                    fontWeight: 'bold', 
                    color: '#2d3748',
                    margin: 0
                  }}>
                    Functional Design Document
                  </h2>
                  <div style={{ position: 'relative' }}>
                    <button
                      onClick={() => setShowFDDDownloadMenu(!showFDDDownloadMenu)}
                      style={{
                        padding: '10px 20px',
                        background: '#48bb78',
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        fontSize: '14px',
                        fontWeight: '600',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                      }}
                    >
                      <Download size={18} />
                      Download FDD
                    </button>
                    {showFDDDownloadMenu && (
                      <div style={{
                        position: 'absolute',
                        right: 0,
                        top: '45px',
                        background: 'white',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                        boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
                        zIndex: 10,
                        minWidth: '180px'
                      }}>
                        <button
                          onClick={() => downloadFDD('txt')}
                          style={{
                            width: '100%',
                            padding: '12px 20px',
                            background: 'none',
                            border: 'none',
                            textAlign: 'left',
                            cursor: 'pointer',
                            fontSize: '14px',
                            color: '#2d3748'
                          }}
                          onMouseOver={(e) => e.currentTarget.style.background = '#f7fafc'}
                          onMouseOut={(e) => e.currentTarget.style.background = 'none'}
                        >
                          Download as TXT
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div style={{
                  background: '#f7fafc',
                  padding: '20px',
                  borderRadius: '12px',
                  marginBottom: '25px'
                }}>
                  <h3 style={{ fontSize: '20px', fontWeight: 'bold', color: '#2d3748', margin: '0 0 5px 0' }}>
                    Project: {fdd.projectName}
                  </h3>
                  <p style={{ fontSize: '14px', color: '#718096', margin: 0 }}>
                    Version: {fdd.version} | Date: {fdd.date}
                  </p>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '25px' }}>
                  <section style={{
                    background: 'white',
                    border: '2px solid #e2e8f0',
                    borderRadius: '10px',
                    padding: '20px'
                  }}>
                    <h3 style={{ fontSize: '22px', fontWeight: 'bold', color: '#2d3748', margin: '0 0 15px 0' }}>
                      1. Introduction
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <div>
                        <h4 style={{ fontSize: '16px', fontWeight: '600', color: '#4a5568', margin: '0 0 5px 0' }}>
                          1.1 Purpose
                        </h4>
                        <p style={{ fontSize: '14px', color: '#718096', margin: 0, lineHeight: '1.6' }}>
                          {fdd.sections.introduction.purpose}
                        </p>
                      </div>
                      <div>
                        <h4 style={{ fontSize: '16px', fontWeight: '600', color: '#4a5568', margin: '0 0 5px 0' }}>
                          1.2 Scope
                        </h4>
                        <p style={{ fontSize: '14px', color: '#718096', margin: 0, lineHeight: '1.6' }}>
                          {fdd.sections.introduction.scope}
                        </p>
                      </div>
                      <div>
                        <h4 style={{ fontSize: '16px', fontWeight: '600', color: '#4a5568', margin: '0 0 5px 0' }}>
                          1.3 Audience
                        </h4>
                        <p style={{ fontSize: '14px', color: '#718096', margin: 0, lineHeight: '1.6' }}>
                          {fdd.sections.introduction.audience}
                        </p>
                      </div>
                    </div>
                  </section>

                  <section style={{
                    background: 'white',
                    border: '2px solid #e2e8f0',
                    borderRadius: '10px',
                    padding: '20px'
                  }}>
                    <h3 style={{ fontSize: '22px', fontWeight: 'bold', color: '#2d3748', margin: '0 0 15px 0' }}>
                      2. Business Requirements
                    </h3>
                    <pre style={{
                      fontSize: '14px',
                      color: '#4a5568',
                      margin: 0,
                      whiteSpace: 'pre-wrap',
                      fontFamily: 'monospace',
                      lineHeight: '1.6'
                    }}>
                      {fdd.sections.businessRequirements}
                    </pre>
                  </section>

                  <section style={{
                    background: 'white',
                    border: '2px solid #e2e8f0',
                    borderRadius: '10px',
                    padding: '20px'
                  }}>
                    <h3 style={{ fontSize: '22px', fontWeight: 'bold', color: '#2d3748', margin: '0 0 15px 0' }}>
                      3. Use Cases
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                      {fdd.sections.useCases.map((uc) => (
                        <div key={uc.id} style={{
                          background: '#f7fafc',
                          padding: '15px',
                          borderRadius: '8px'
                        }}>
                          <h4 style={{ fontSize: '16px', fontWeight: '600', color: '#2d3748', margin: '0 0 10px 0' }}>
                            {uc.id}: {uc.name}
                          </h4>
                          <p style={{ fontSize: '14px', color: '#4a5568', margin: '0 0 5px 0' }}>
                            <strong>Actor:</strong> {uc.actor}
                          </p>
                          <p style={{ fontSize: '14px', color: '#4a5568', margin: '0 0 8px 0' }}>
                            <strong>Precondition:</strong> {uc.precondition}
                          </p>
                          <p style={{ fontSize: '14px', fontWeight: '600', color: '#4a5568', margin: '0 0 5px 0' }}>
                            Main Flow:
                          </p>
                          <ol style={{ margin: 0, paddingLeft: '20px', fontSize: '14px', color: '#4a5568' }}>
                            {uc.mainFlow.map((step, idx) => (
                              <li key={idx} style={{ marginBottom: '3px' }}>{step}</li>
                            ))}
                          </ol>
                          <p style={{ fontSize: '14px', color: '#4a5568', margin: '8px 0 0 0' }}>
                            <strong>Postcondition:</strong> {uc.postcondition}
                          </p>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section style={{
                    background: 'white',
                    border: '2px solid #e2e8f0',
                    borderRadius: '10px',
                    padding: '20px'
                  }}>
                    <h3 style={{ fontSize: '22px', fontWeight: 'bold', color: '#2d3748', margin: '0 0 15px 0' }}>
                      4. Non-Functional Requirements
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <div>
                        <h4 style={{ fontSize: '16px', fontWeight: '600', color: '#4a5568', margin: '0 0 5px 0' }}>
                          Performance
                        </h4>
                        <p style={{ fontSize: '14px', color: '#718096', margin: 0, lineHeight: '1.6' }}>
                          {fdd.sections.nonFunctionalRequirements.performance}
                        </p>
                      </div>
                      <div>
                        <h4 style={{ fontSize: '16px', fontWeight: '600', color: '#4a5568', margin: '0 0 5px 0' }}>
                          Security
                        </h4>
                        <p style={{ fontSize: '14px', color: '#718096', margin: 0, lineHeight: '1.6' }}>
                          {fdd.sections.nonFunctionalRequirements.security}
                        </p>
                      </div>
                      <div>
                        <h4 style={{ fontSize: '16px', fontWeight: '600', color: '#4a5568', margin: '0 0 5px 0' }}>
                          Scalability
                        </h4>
                        <p style={{ fontSize: '14px', color: '#718096', margin: 0, lineHeight: '1.6' }}>
                          {fdd.sections.nonFunctionalRequirements.scalability}
                        </p>
                      </div>
                      <div>
                        <h4 style={{ fontSize: '16px', fontWeight: '600', color: '#4a5568', margin: '0 0 5px 0' }}>
                          Availability
                        </h4>
                        <p style={{ fontSize: '14px', color: '#718096', margin: 0, lineHeight: '1.6' }}>
                          {fdd.sections.nonFunctionalRequirements.availability}
                        </p>
                      </div>
                    </div>
                  </section>

                  <section style={{
                    background: 'white',
                    border: '2px solid #e2e8f0',
                    borderRadius: '10px',
                    padding: '20px'
                  }}>
                    <h3 style={{ fontSize: '22px', fontWeight: 'bold', color: '#2d3748', margin: '0 0 15px 0' }}>
                      5. Assumptions
                    </h3>
                    <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '14px', color: '#4a5568' }}>
                      {fdd.sections.assumptions.map((assumption, idx) => (
                        <li key={idx} style={{ marginBottom: '8px', lineHeight: '1.5' }}>{assumption}</li>
                      ))}
                    </ul>
                  </section>

                  <section style={{
                    background: 'white',
                    border: '2px solid #e2e8f0',
                    borderRadius: '10px',
                    padding: '20px'
                  }}>
                    <h3 style={{ fontSize: '22px', fontWeight: 'bold', color: '#2d3748', margin: '0 0 15px 0' }}>
                      6. Dependencies
                    </h3>
                    <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '14px', color: '#4a5568' }}>
                      {fdd.sections.dependencies.map((dependency, idx) => (
                        <li key={idx} style={{ marginBottom: '8px', lineHeight: '1.5' }}>{dependency}</li>
                      ))}
                    </ul>
                  </section>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
