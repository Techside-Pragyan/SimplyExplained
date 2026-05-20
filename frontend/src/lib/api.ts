const API_BASE_URL = 'http://localhost:5000/api';

// Helper to check if running in the browser
const isClient = typeof window !== 'undefined';

export const api = {
  setToken(token: string) {
    if (isClient) {
      localStorage.setItem('simply_explained_token', token);
    }
  },

  getToken() {
    if (isClient) {
      return localStorage.getItem('simply_explained_token');
    }
    return null;
  },

  logout() {
    if (isClient) {
      localStorage.removeItem('simply_explained_token');
    }
  },

  async request(endpoint: string, options: RequestInit = {}) {
    const token = this.getToken();
    const headers = new Headers(options.headers || {});

    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }

    if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
      headers.set('Content-Type', 'application/json');
    }

    const config = {
      ...options,
      headers,
    };

    const response = await fetch(`${API_BASE_URL}${endpoint}`, config);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `Request failed with status ${response.status}`);
    }

    return response.json();
  },

  // === AUTHENTICATION API ===
  async login(email: string, password: string) {
    const data = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (data.token) {
      this.setToken(data.token);
    }
    return data;
  },

  async register(username: string, email: string, password: string) {
    const data = await this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, email, password }),
    });
    if (data.token) {
      this.setToken(data.token);
    }
    return data;
  },

  async getMe() {
    return this.request('/auth/me');
  },

  async addXP(xpToAdd: number) {
    return this.request('/auth/xp', {
      method: 'POST',
      body: JSON.stringify({ xpToAdd }),
    });
  },

  // === TOPICS / EXPLANATIONS API ===
  async generateTopic(topic: string, subject: string, difficulty: string, style: string, language = 'English') {
    return this.request('/topics/generate', {
      method: 'POST',
      body: JSON.stringify({ topic, subject, difficulty, style, language }),
    });
  },

  async getTopics() {
    return this.request('/topics');
  },

  async getTopic(id: string) {
    return this.request('/topics/' + id);
  },

  async bookmarkTopic(id: string, isBookmarked: boolean) {
    return this.request(`/topics/${id}/bookmark`, {
      method: 'PUT',
      body: JSON.stringify({ isBookmarked }),
    });
  },

  // === QUIZZES API ===
  async generateQuiz(topic: string, subject: string, difficulty: string, language = 'English') {
    return this.request('/quizzes/generate', {
      method: 'POST',
      body: JSON.stringify({ topic, subject, difficulty, language }),
    });
  },

  async submitQuiz(topic: string, subject: string, difficulty: string, score: number, questions: any[], feedback?: string) {
    return this.request('/quizzes/submit', {
      method: 'POST',
      body: JSON.stringify({ topic, subject, difficulty, score, questions, feedback }),
    });
  },

  async getQuizzes() {
    return this.request('/quizzes');
  },

  // === FLASHCARDS API ===
  async generateFlashcards(topic: string, language = 'English') {
    return this.request('/flashcards/generate', {
      method: 'POST',
      body: JSON.stringify({ topic, language }),
    });
  },

  async getFlashcards() {
    return this.request('/flashcards');
  },

  async deleteFlashcard(id: string) {
    return this.request('/flashcards/' + id, {
      method: 'DELETE',
    });
  },

  // === ROADMAPS API ===
  async generateRoadmap(topic: string, language = 'English') {
    return this.request('/roadmaps/generate', {
      method: 'POST',
      body: JSON.stringify({ topic, language }),
    });
  },

  async getRoadmaps() {
    return this.request('/roadmaps');
  },

  async updateRoadmapNode(id: string, nodeId: string, status: 'locked' | 'unlocked' | 'completed') {
    return this.request(`/roadmaps/${id}/nodes/${nodeId}`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
  },

  // === AEGIS TUTOR API ===
  async sendTutorMessage(chatHistory: Array<{ role: 'user' | 'tutor'; text: string }>, message: string, topic: string, language = 'English') {
    return this.request('/tutor/chat', {
      method: 'POST',
      body: JSON.stringify({ chatHistory, message, topic, language }),
    });
  },

  // === DOCUMENT ANALYZER API ===
  async analyzeDocument(pdfBase64?: string, textContent?: string) {
    return this.request('/docs/analyze', {
      method: 'POST',
      body: JSON.stringify({ pdfBase64, textContent }),
    });
  },
};
