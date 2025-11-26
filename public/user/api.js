const API_BASE_URL = 'http://localhost:3001/api';

class APIService {
  constructor() {
    this.token = null;
  }

  setToken(token) {
    this.token = token;
  }

  getToken() {
    return this.token;
  }

  async request(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Request failed');
      }

      return data;
    } catch (error) {
      throw error;
    }
  }

  
  async register(userData) {
    return await this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData)
    });
  }

  async login(credentials) {
    const response = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials)
    });
    
    if (response.success && response.token) {
      this.setToken(response.token);
    }
    
    return response;
  }

  async verifyAdminPin(pin) {
    return await this.request('/auth/verify-pin', {
      method: 'POST',
      body: JSON.stringify({ pin })
    });
  }

  
  async getPets() {
    return await this.request('/pets');
  }

  async getPetById(petId) {
    return await this.request(`/pets/${petId}`);
  }

  async getPetsByOwner(ownerId) {
    return await this.request(`/pets/owner/${ownerId}`);
  }

  async createPet(petData) {
    return await this.request('/pets', {
      method: 'POST',
      body: JSON.stringify(petData)
    });
  }

  async updatePet(petId, petData) {
    return await this.request(`/pets/${petId}`, {
      method: 'PUT',
      body: JSON.stringify(petData)
    });
  }

  async deletePet(petId) {
    return await this.request(`/pets/${petId}`, {
      method: 'DELETE'
    });
  }

  
  async getAppointments() {
    return await this.request('/appointments');
  }

  async getUserAppointments(userId) {
    return await this.request(`/appointments/user/${userId}`);
  }

  async getAppointmentById(appointmentId) {
    return await this.request(`/appointments/${appointmentId}`);
  }

  async createAppointment(appointmentData) {
    return await this.request('/appointments', {
      method: 'POST',
      body: JSON.stringify(appointmentData)
    });
  }

  async updateAppointment(appointmentId, appointmentData) {
    return await this.request(`/appointments/${appointmentId}`, {
      method: 'PUT',
      body: JSON.stringify(appointmentData)
    });
  }

  async cancelAppointment(appointmentId, reason) {
    return await this.request(`/appointments/${appointmentId}`, {
      method: 'PUT',
      body: JSON.stringify({
        status: 'cancelled',
        cancelledAt: new Date(),
        cancellationReason: reason
      })
    });
  }

  async deleteAppointment(appointmentId) {
    return await this.request(`/appointments/${appointmentId}`, {
      method: 'DELETE'
    });
  }

  async getAvailableDates(staffId) {
    return await this.request(`/appointments/available-dates/${staffId}`);
  }

  async getAvailableSlots(staffId, date, serviceId) {
    return await this.request(`/appointments/available-slots?staffId=${staffId}&date=${date}&serviceId=${serviceId}`);
  }

  async getMyAppointments() {
    return await this.request('/appointments/my-appointments');
  }

  async getAllAppointments(filters = {}) {
    const queryParams = new URLSearchParams(filters).toString();
    return await this.request(`/appointments/all${queryParams ? '?' + queryParams : ''}`);
  }

  async updateAppointmentStatus(appointmentId, status, adminNotes = '') {
    return await this.request(`/appointments/${appointmentId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, adminNotes })
    });
  }

  async cancelAppointmentNew(appointmentId, reason, cancelledBy = 'user') {
    return await this.request(`/appointments/${appointmentId}/cancel`, {
      method: 'PATCH',
      body: JSON.stringify({ reason, cancelledBy })
    });
  }

  async getServices() {
    return await this.request('/services');
  }

  async getServiceById(serviceId) {
    return await this.request(`/services/${serviceId}`);
  }

  async createService(serviceData) {
    return await this.request('/services', {
      method: 'POST',
      body: JSON.stringify(serviceData)
    });
  }

  async updateService(serviceId, serviceData) {
    return await this.request(`/services/${serviceId}`, {
      method: 'PUT',
      body: JSON.stringify(serviceData)
    });
  }

  async deleteService(serviceId) {
    return await this.request(`/services/${serviceId}`, {
      method: 'DELETE'
    });
  }

  
  async getStaff() {
    return await this.request('/staff');
  }

  async getStaffById(staffId) {
    return await this.request(`/staff/${staffId}`);
  }

  async getActiveStaff(role = null) {
    let url = '/staff?isActive=true';
    if (role) {
      url += `&role=${role}`;
    }
    return await this.request(url);
  }

  async createStaff(staffData) {
    return await this.request('/staff', {
      method: 'POST',
      body: JSON.stringify(staffData)
    });
  }

  async updateStaff(staffId, staffData) {
    return await this.request(`/staff/${staffId}`, {
      method: 'PUT',
      body: JSON.stringify(staffData)
    });
  }

  async deleteStaff(staffId) {
    return await this.request(`/staff/${staffId}`, {
      method: 'DELETE'
    });
  }

  async updateStaffSchedule(staffId, weeklySchedule) {
    return await this.request(`/staff/${staffId}/schedule`, {
      method: 'PUT',
      body: JSON.stringify({ weeklySchedule })
    });
  }

  
  
  async getSchedule() {
    return await this.request('/schedule');
  }

  
  async getGallery() {
    return await this.request('/gallery');
  }

  async uploadPhoto(formData) {
    const url = `${API_BASE_URL}/gallery`;
    const headers = {};

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: formData 
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Upload failed');
      }

      return data;
    } catch (error) {
      throw error;
    }
  }

  
  async getDashboardStats() {
    return await this.request('/dashboard/stats');
  }
}

const apiService = new APIService();

if (typeof window !== 'undefined') {
  window.apiService = apiService;
}