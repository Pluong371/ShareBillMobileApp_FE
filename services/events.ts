import api from './api';

export interface CreateEventData {
  name: string;
  description?: string;
  date: string;
  image?: string;
}

export interface UpdateEventData {
  name?: string;
  description?: string;
  date?: string;
  image?: string;
}

export interface EventResponse {
  id: string;
  name: string;
  description: string;
  date: string;
  image: string;
  creatorId: string;
  totalAmount: number;
  memberCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface EventMemberResponse {
  id: string;
  eventId: string;
  userId: string;
  role: 'admin' | 'member';
  joinedAt: string;
  user: {
    id: string;
    email: string;
    displayName: string;
  };
}

class EventsService {
  async uploadEventImage(imageUri: string): Promise<string> {
    try {
      const formData = new FormData();
      
      const filename = imageUri.split('/').pop() || 'event-image.jpg';
      const match = /\.(\w+)$/.exec(filename);
      const type = match ? `image/${match[1]}` : 'image/jpeg';

      formData.append('image', {
        uri: imageUri,
        name: filename,
        type: type,
      } as any);

      const response = await api.post<{ success: boolean; imageUrl: string }>(
        '/events/upload-image',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );

      return response.imageUrl;
    } catch (error: any) {
      console.error('Upload event image error:', error);
      throw new Error(
        error.response?.data?.error ||
          error.response?.data?.message ||
          error.message ||
          'Failed to upload event image'
      );
    }
  }

  async createEvent(data: CreateEventData): Promise<EventResponse> {
    try {
      const response = await api.post<{
        success: boolean;
        message: string;
        eventId: string;
        event: EventResponse;
      }>('/events', data);

      return response.event;
    } catch (error: any) {
      console.error('Create event error:', error);
      throw new Error(
        error.response?.data?.error ||
        error.response?.data?.message || 
        error.message || 
        'Failed to create event'
      );
    }
  }

  async getEvents(): Promise<EventResponse[]> {
    try {
      const response = await api.get<{
        success: boolean;
        events: EventResponse[];
        count: number;
      }>('/events');

      return response.events;
    } catch (error: any) {
      console.error('Get events error:', error);
      throw new Error(
        error.response?.data?.error ||
        error.response?.data?.message || 
        error.message || 
        'Failed to fetch events'
      );
    }
  }

  async getEventById(eventId: string): Promise<EventResponse> {
    try {
      const response = await api.get<{
        success: boolean;
        event: EventResponse;
      }>(`/events/${eventId}`);

      return response.event;
    } catch (error: any) {
      console.error('Get event error:', error);
      throw new Error(
        error.response?.data?.error ||
        error.response?.data?.message || 
        error.message || 
        'Failed to fetch event'
      );
    }
  }

  async getEventMembers(eventId: string): Promise<EventMemberResponse[]> {
    try {
      const response = await api.get<{
        success: boolean;
        members: EventMemberResponse[];
        count: number;
      }>(`/events/${eventId}/members`);

      return response.members;
    } catch (error: any) {
      console.error('Get event members error:', error);
      throw new Error(
        error.response?.data?.error ||
        error.response?.data?.message || 
        error.message || 
        'Failed to fetch members'
      );
    }
  }

  async addMember(eventId: string, userId: string, role: 'admin' | 'member' = 'member'): Promise<EventMemberResponse> {
    try {
      const response = await api.post<{
        success: boolean;
        message: string;
        member: EventMemberResponse;
      }>(`/events/${eventId}/members`, { userId, role });

      return response.member;
    } catch (error: any) {
      console.error('Add member error:', error);
      throw new Error(
        error.response?.data?.error ||
        error.response?.data?.message || 
        error.message || 
        'Failed to add member'
      );
    }
  }

  async updateEvent(eventId: string, data: UpdateEventData): Promise<EventResponse> {
    try {
      const response = await api.put<{
        success: boolean;
        message: string;
        event: EventResponse;
      }>(`/events/${eventId}`, data);

      return response.event;
    } catch (error: any) {
      console.error('Update event error:', error);
      throw new Error(
        error.response?.data?.error ||
        error.response?.data?.message || 
        error.message || 
        'Failed to update event'
      );
    }
  }

  async deleteEvent(eventId: string): Promise<void> {
    try {
      await api.delete(`/events/${eventId}`);
    } catch (error: any) {
      console.error('Delete event error:', error);
      throw new Error(
        error.response?.data?.error ||
        error.response?.data?.message || 
        error.message || 
        'Failed to delete event'
      );
    }
  }
}

export default new EventsService();
