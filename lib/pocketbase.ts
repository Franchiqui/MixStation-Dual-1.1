import PocketBase from 'pocketbase';

/** URL de PocketBase. En otra app: .env con NEXT_PUBLIC_POCKETBASE_URL */
export function getPocketBaseUrl(): string {
  return process.env.NEXT_PUBLIC_POCKETBASE_URL ?? 'http://127.0.0.1:8090';
}

const pb = new PocketBase(getPocketBaseUrl());

/** Opciones por defecto para la cookie de sesión (reutilizable) */
export const authCookieOptions = {
  httpOnly: false,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'Lax' as const,
  path: '/',
  maxAge: 30 * 24 * 60 * 60, // 30 días
};

export interface TrackRecord {
  id?: string;
  titulo: string;
  artista: string;
  BPM: number;
  key: string;
  genre: string;
  file_path: string;
  file?: string;
  created?: string;
  updated?: string;
}

export interface TrackUploadRecord extends Omit<TrackRecord, 'file'> {
  file?: File;
}

class TrackService {
  async loginAsAdmin(): Promise<boolean> {
    try {
      console.log('🔐 Iniciando sesión como administrador...');
      await pb.admins.authWithPassword('admin@example.com', 'admin123');
      console.log('✅ Sesión de administrador iniciada');
      return true;
    } catch (error) {
      console.error('❌ Error al iniciar sesión como admin:', error);
      console.log('💡 Necesitas configurar un admin en PocketBase');
      console.log('🔗 Ve a: http://127.0.0.1:8090/_/');
      console.log('📋 Crea un admin con email: admin@example.com, password: admin123');
      return false;
    }
  }

  async createCollection(): Promise<boolean> {
    try {
      console.log('🔨 Creando colección "canciones"...');
      
      // Primero iniciar sesión como admin
      const loggedIn = await this.loginAsAdmin();
      if (!loggedIn) {
        return false;
      }
      
      // Definir el esquema de la colección
      const collection = {
        name: 'canciones',
        type: 'base',
        schema: [
          {
            name: 'titulo',
            type: 'text',
            required: true,
            options: {
              min: 1,
              max: 200
            }
          },
          {
            name: 'artista',
            type: 'text',
            required: false,
            options: {
              min: 1,
              max: 200
            }
          },
          {
            name: 'BPM',
            type: 'number',
            required: false,
            options: {
              min: 0,
              max: 999
            }
          },
          {
            name: 'key',
            type: 'text',
            required: false,
            options: {
              min: 1,
              max: 10
            }
          },
          {
            name: 'genre',
            type: 'text',
            required: false,
            options: {
              min: 1,
              max: 100
            }
          },
          {
            name: 'file_path',
            type: 'text',
            required: false,
            options: {
              min: 1,
              max: 500
            }
          },
          {
            name: 'file',
            type: 'file',
            required: false,
            options: {
              maxSelect: 1,
              maxSize: 50000000, // 50MB
              allowedTypes: ['audio/mp3', 'audio/wav', 'audio/ogg', 'audio/m4a']
            }
          }
        ]
      };
      
      await pb.collections.create(collection);
      console.log('✅ Colección "canciones" creada exitosamente');
      return true;
    } catch (error) {
      console.error('❌ Error al crear la colección:', error);
      return false;
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      console.log('🔍 Probando conexión a PocketBase...');
      
      // 1. Verificar si PocketBase está corriendo
      try {
        const healthCheck = await pb.send('/api/health', {});
        console.log('✅ PocketBase está corriendo');
      } catch (healthError) {
        console.error('❌ PocketBase no está corriendo:', healthError);
        console.log('💡 Inicia PocketBase con: npm run pocketbase:start');
        return false;
      }
      
      // 2. Verificar si el panel de admin está disponible
      try {
        await pb.send('/api/admins', {});
        console.log('✅ Panel de admin está disponible');
      } catch (adminError) {
        console.error('❌ Panel de admin no disponible:', adminError);
        console.log('💡 PocketBase podría estar corriendo en modo --demo o --readOnly');
        console.log('🔗 Verifica: http://127.0.0.1:8090/_/');
        return false;
      }
      
      // 3. Verificar si ya estamos autenticados como admin
      if (pb.authStore.isValid) {
        console.log('✅ Ya estamos autenticados como admin');
      } else {
        console.log('🔐 No estamos autenticados, intentando login...');
        const loggedIn = await this.loginAsAdmin();
        if (!loggedIn) {
          return false;
        }
      }
      
      // 4. Verificar si la colección existe
      try {
        const records = await pb.collection('canciones').getList(1, 1);
        console.log('✅ Colección "canciones" existe');
        console.log('📊 Total de registros:', records.totalItems);
        return true;
      } catch (collectionError) {
        console.log('⚠️ La colección "canciones" no existe, creándola automáticamente...');
        
        const created = await this.createCollection();
        if (created) {
          console.log('✅ Colección creada y lista para usar');
          return true;
        } else {
          console.log('❌ No se pudo crear la colección');
          return false;
        }
      }
    } catch (error) {
      console.error('❌ Error general en testConnection:', error);
      return false;
    }
  }

  async clearAllTracks(): Promise<boolean> {
    try {
      console.log('🗑️ Limpiando todos los registros de canciones...');
      const records = await pb.collection('canciones').getFullList();
      
      for (const record of records) {
        await pb.collection('canciones').delete(record.id);
      }
      
      console.log('✅ Se eliminaron', records.length, 'registros');
      return true;
    } catch (error) {
      console.error('❌ Error al limpiar registros:', error);
      return false;
    }
  }

  async getTrackCount(): Promise<number> {
    try {
      const records = await pb.collection('canciones').getFullList();
      return records.length;
    } catch (error) {
      console.error('❌ Error al contar registros:', error);
      return 0;
    }
  }
  async getTracks(): Promise<TrackRecord[]> {
    try {
      const records = await pb.collection('canciones').getFullList({
        sort: '-created',
      });
      return records.map(record => ({
        id: record.id,
        titulo: record.titulo,
        artista: record.artista,
        BPM: record.BPM,
        key: record.key,
        genre: record.genre,
        file_path: record.file_path,
        file: record.file,
        created: record.created,
        updated: record.updated,
      }));
    } catch (error) {
      console.error('Error fetching tracks:', error);
      return [];
    }
  }

  async addTrack(track: TrackUploadRecord): Promise<TrackRecord | null> {
    try {
      console.log('🔄 Intentando crear registro en PocketBase con archivo...');
      console.log('📝 Datos a enviar:', track);
      
      let record;
      
      if (track.file) {
        // Si hay un archivo, usar FormData para subirlo
        const formData = new FormData();
        formData.append('titulo', track.titulo);
        formData.append('artista', track.artista);
        formData.append('BPM', track.BPM.toString());
        formData.append('key', track.key);
        formData.append('genre', track.genre);
        formData.append('file_path', track.file_path);
        formData.append('file', track.file);
        
        console.log('📁 Subiendo archivo:', track.file.name, 'tamaño:', track.file.size);
        
        record = await pb.collection('canciones').create(formData);
        
        // Actualizar la URL con la URL real del archivo guardado
        if (record.file) {
          try {
            const fileName = Array.isArray(record.file) ? record.file[0] : record.file;
            const collectionId = record.collectionId || 'canciones';
            const baseUrl = getPocketBaseUrl();
            const finalUrl = `${baseUrl}/api/files/${collectionId}/${record.id}/${fileName}`;
            record.file_path = finalUrl;

            // Persistir file_path en el registro
            await pb.collection('canciones').update(record.id, { file_path: finalUrl });
            console.log('🔗 URL real del archivo guardado:', record.file_path);
          } catch (urlError) {
            console.warn('⚠️ No se pudo obtener o guardar la URL del archivo:', urlError);
            // Mantener la URL temporal si falla
          }
        }
      } else {
        // Si no hay archivo, crear sin archivo
        record = await pb.collection('canciones').create(track);
      }
      
      console.log('✅ Registro creado exitosamente en PocketBase:', record.id);
      console.log('📊 Registro completo:', record);
      
      return {
        id: record.id,
        titulo: record.titulo,
        artista: record.artista,
        BPM: record.BPM,
        key: record.key,
        genre: record.genre,
        file_path: record.file_path,
        file: record.file,
        created: record.created,
        updated: record.updated,
      };
    } catch (error) {
      console.error('❌ Error detallado al añadir track a PocketBase:', error);
      console.error('📋 Tipo de error:', error instanceof Error ? error.constructor.name : 'Unknown');
      console.error('📋 Mensaje de error:', error instanceof Error ? error.message : String(error));
      console.error('📋 Stack trace:', error instanceof Error ? error.stack : 'No stack available');
      return null;
    }
  }

  async updateTrack(id: string, track: Partial<TrackRecord>): Promise<TrackRecord | null> {
    try {
      const record = await pb.collection('canciones').update(id, track);
      return {
        id: record.id,
        titulo: record.titulo,
        artista: record.artista,
        BPM: record.BPM,
        key: record.key,
        genre: record.genre,
        file_path: record.file_path,
        file: record.file,
        created: record.created,
        updated: record.updated,
      };
    } catch (error) {
      console.error('Error updating track:', error);
      return null;
    }
  }

  async deleteTrack(id: string): Promise<boolean> {
    try {
      await pb.collection('canciones').delete(id);
      return true;
    } catch (error) {
      console.error('Error deleting track:', error);
      return false;
    }
  }

  async initializeDatabase(): Promise<void> {
    try {
      // Check if we can connect to PocketBase
      await pb.collection('canciones').getFirstListItem('', { skipTotal: true });
      console.log('✅ PocketBase connected successfully');
    } catch (error) {
      console.error('❌ PocketBase connection failed:', error);
      console.log('💡 Make sure PocketBase is running on http://127.0.0.1:8090');
    }
  }
}

export const trackService = new TrackService();
export default pb;