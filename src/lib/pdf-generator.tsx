import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Image,
  pdf,
} from '@react-pdf/renderer'
import { ref, getBlob } from 'firebase/storage'
import { storage } from '@/config/firebase'
import type { Transportista } from '@/types/transportista'
import { formatDate, getExpirationStatus } from './date-utils'

// Helper to extract storage path from download URL
function getPathFromUrl(url: string): string | null {
  try {
    const match = url.match(/\/o\/(.+?)\?/)
    if (match) {
      return decodeURIComponent(match[1])
    }
    return null
  } catch {
    return null
  }
}

// Helper function to convert image URL to base64 using Firebase Storage SDK
async function urlToBase64(url: string): Promise<string | null> {
  try {
    // Try to get the blob using Firebase Storage SDK
    const path = getPathFromUrl(url)
    if (path) {
      const storageRef = ref(storage, path)
      const blob = await getBlob(storageRef)
      return new Promise((resolve) => {
        const reader = new FileReader()
        reader.onloadend = () => resolve(reader.result as string)
        reader.onerror = () => resolve(null)
        reader.readAsDataURL(blob)
      })
    }

    // Fallback: try direct fetch
    const response = await fetch(url)
    const blob = await response.blob()
    return new Promise((resolve) => {
      const reader = new FileReader()
      reader.onloadend = () => resolve(reader.result as string)
      reader.onerror = () => resolve(null)
      reader.readAsDataURL(blob)
    })
  } catch (error) {
    console.error('Error converting image to base64:', error)
    return null
  }
}

// Pre-process transportista images to base64
interface ProcessedImages {
  photoUrl?: string | null
  idFrontUrl?: string | null
  idBackUrl?: string | null
  driverLicenseUrl?: string | null
  driverLicenseBackUrl?: string | null
  vehicleRegistrationUrl?: string | null
  vehicleRegistrationBackUrl?: string | null
  vehicleInspectionUrl?: string | null
  insurancePolicyUrl?: string | null
  senasaUrl?: string | null
  healthCardUrl?: string | null
  municipalPermitUrl?: string | null
  disinfectionCertUrl?: string | null
  vehicleImages: (string | null)[]
}

async function processImages(transportista: Transportista): Promise<ProcessedImages> {
  const promises: Promise<string | null>[] = []

  // Collect all image URLs to process
  const urls = [
    transportista.photoUrl,
    transportista.idDocument.frontUrl,
    transportista.idDocument.backUrl,
    transportista.driverLicense?.url,
    transportista.driverLicense?.backUrl,
    transportista.vehicleRegistration?.url,
    transportista.vehicleRegistration?.backUrl,
    transportista.vehicleInspection?.url,
    transportista.insurancePolicy?.url,
    transportista.senasa?.url,
    transportista.healthCard?.url,
    transportista.municipalPermit?.url,
    transportista.disinfectionCert?.url,
  ]

  // Process main images
  for (const url of urls) {
    if (url) {
      promises.push(urlToBase64(url))
    } else {
      promises.push(Promise.resolve(null))
    }
  }

  // Process vehicle images
  const vehicleImagePromises = (transportista.vehicleImages?.urls || []).map(url =>
    urlToBase64(url)
  )

  const [mainResults, vehicleResults] = await Promise.all([
    Promise.all(promises),
    Promise.all(vehicleImagePromises)
  ])

  return {
    photoUrl: mainResults[0],
    idFrontUrl: mainResults[1],
    idBackUrl: mainResults[2],
    driverLicenseUrl: mainResults[3],
    driverLicenseBackUrl: mainResults[4],
    vehicleRegistrationUrl: mainResults[5],
    vehicleRegistrationBackUrl: mainResults[6],
    vehicleInspectionUrl: mainResults[7],
    insurancePolicyUrl: mainResults[8],
    senasaUrl: mainResults[9],
    healthCardUrl: mainResults[10],
    municipalPermitUrl: mainResults[11],
    disinfectionCertUrl: mainResults[12],
    vehicleImages: vehicleResults,
  }
}

const styles = StyleSheet.create({
  page: {
    padding: 30,
    fontFamily: 'Helvetica',
    backgroundColor: '#ffffff',
  },
  header: {
    flexDirection: 'row',
    marginBottom: 20,
    borderBottom: '2 solid #D6F99D',
    paddingBottom: 15,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#161616',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
  },
  section: {
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#161616',
    marginBottom: 8,
    borderBottom: '1 solid #eee',
    paddingBottom: 4,
    backgroundColor: '#f5f5f5',
    padding: 6,
  },
  row: {
    flexDirection: 'row',
    marginBottom: 6,
    alignItems: 'center',
  },
  label: {
    width: 140,
    fontSize: 9,
    color: '#666',
  },
  value: {
    flex: 1,
    fontSize: 9,
    color: '#161616',
  },
  statusBadge: {
    fontSize: 8,
    padding: '2 6',
    borderRadius: 3,
  },
  statusValid: {
    backgroundColor: '#d4edda',
    color: '#155724',
  },
  statusWarning: {
    backgroundColor: '#fff3cd',
    color: '#856404',
  },
  statusCritical: {
    backgroundColor: '#ffe5d0',
    color: '#c45006',
  },
  statusExpired: {
    backgroundColor: '#f8d7da',
    color: '#721c24',
  },
  footer: {
    position: 'absolute',
    bottom: 20,
    left: 30,
    right: 30,
    textAlign: 'center',
    fontSize: 7,
    color: '#999',
    borderTop: '1 solid #eee',
    paddingTop: 8,
  },
  profilePhoto: {
    width: 70,
    height: 70,
    borderRadius: 35,
    marginRight: 15,
  },
  profileHeader: {
    flexDirection: 'row',
    marginBottom: 20,
    alignItems: 'center',
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#161616',
    marginBottom: 3,
  },
  profileDNI: {
    fontSize: 10,
    color: '#666',
  },
  documentGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  documentCard: {
    width: '48%',
    marginBottom: 10,
    border: '1 solid #e0e0e0',
    borderRadius: 4,
    padding: 8,
  },
  documentTitle: {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#161616',
    marginBottom: 5,
  },
  documentImage: {
    width: '100%',
    height: 100,
    objectFit: 'contain',
    marginBottom: 5,
    backgroundColor: '#f9f9f9',
  },
  documentInfo: {
    fontSize: 8,
    color: '#666',
  },
  vehicleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  vehicleImage: {
    width: '31%',
    height: 60,
    objectFit: 'cover',
    borderRadius: 3,
  },
  pageNumber: {
    position: 'absolute',
    bottom: 20,
    right: 30,
    fontSize: 8,
    color: '#999',
  },
})

// Spanish labels for status
function getStatusLabelSpanish(status: string): string {
  switch (status) {
    case 'valid':
      return 'Vigente'
    case 'warning':
      return 'Por vencer'
    case 'critical':
      return 'Crítico'
    case 'expired':
      return 'Vencido'
    default:
      return 'Sin datos'
  }
}

function getStatusStyle(status: string) {
  switch (status) {
    case 'valid':
      return styles.statusValid
    case 'warning':
      return styles.statusWarning
    case 'critical':
      return styles.statusCritical
    case 'expired':
      return styles.statusExpired
    default:
      return {}
  }
}

interface TransportistaPDFProps {
  transportista: Transportista
  images: ProcessedImages
}

function TransportistaPDF({ transportista, images }: TransportistaPDFProps) {
  const documentsWithExpiration = [
    { label: 'Registro de Conducir', data: transportista.driverLicense, hasBack: true },
    { label: 'VTV', data: transportista.vehicleInspection, hasBack: false },
    { label: 'Póliza de Seguro', data: transportista.insurancePolicy, hasBack: false },
    { label: 'SENASA', data: transportista.senasa, hasBack: false },
    { label: 'Libreta Sanitaria', data: transportista.healthCard, hasBack: false },
    { label: 'Habilitación Municipal', data: transportista.municipalPermit, hasBack: false },
    { label: 'Certificado de Desinfección', data: transportista.disinfectionCert, hasBack: false },
  ].filter((doc) => doc.data?.expirationDate)

  return (
    <Document>
      {/* Page 1: Profile and Documentation Status */}
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.title}>Moove Logística</Text>
            <Text style={styles.subtitle}>Ficha del Transportista</Text>
          </View>
        </View>

        {/* Profile */}
        <View style={styles.profileHeader}>
          {images.photoUrl && (
            <Image style={styles.profilePhoto} src={images.photoUrl} />
          )}
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>
              {transportista.firstName} {transportista.lastName}
            </Text>
            <Text style={styles.profileDNI}>
              DNI: {transportista.idDocument.number}
            </Text>
          </View>
        </View>

        {/* Personal Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Información Personal</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Nombre Completo:</Text>
            <Text style={styles.value}>
              {transportista.firstName} {transportista.lastName}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Número de DNI:</Text>
            <Text style={styles.value}>{transportista.idDocument.number}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Estado:</Text>
            <Text style={styles.value}>
              {transportista.active ? 'Activo' : 'Inactivo'}
            </Text>
          </View>
        </View>

        {/* Documentation Status */}
        {documentsWithExpiration.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Estado de Documentación</Text>
            {documentsWithExpiration.map((doc, index) => {
              const status = getExpirationStatus(doc.data!.expirationDate)
              return (
                <View key={index} style={styles.row}>
                  <Text style={styles.label}>{doc.label}:</Text>
                  <Text style={styles.value}>
                    Vence: {formatDate(doc.data!.expirationDate)}
                  </Text>
                  <Text style={[styles.statusBadge, getStatusStyle(status)]}>
                    {getStatusLabelSpanish(status)}
                  </Text>
                </View>
              )
            })}
          </View>
        )}

        {/* Documents Summary */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Resumen de Documentos Cargados</Text>
          <View style={styles.row}>
            <Text style={styles.label}>DNI (Frente):</Text>
            <Text style={styles.value}>
              {transportista.idDocument.frontUrl ? 'Cargado' : 'No cargado'}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>DNI (Dorso):</Text>
            <Text style={styles.value}>
              {transportista.idDocument.backUrl ? 'Cargado' : 'No cargado'}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Cédula Verde:</Text>
            <Text style={styles.value}>
              {transportista.vehicleRegistration?.url ? 'Cargado' : 'No cargado'}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Imágenes del Vehículo:</Text>
            <Text style={styles.value}>
              {transportista.vehicleImages?.urls?.length || 0} imagen(es)
            </Text>
          </View>
        </View>

        <Text style={styles.footer}>
          Documento generado el {formatDate(new Date())} - Moove Logística
        </Text>
        <Text style={styles.pageNumber}>Página 1</Text>
      </Page>

      {/* Page 2: ID Documents */}
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.title}>Documentos de Identidad</Text>
            <Text style={styles.subtitle}>
              {transportista.firstName} {transportista.lastName}
            </Text>
          </View>
        </View>

        <View style={styles.documentGrid}>
          {images.idFrontUrl && (
            <View style={styles.documentCard}>
              <Text style={styles.documentTitle}>DNI - Frente</Text>
              <Image
                style={styles.documentImage}
                src={images.idFrontUrl}
              />
              <Text style={styles.documentInfo}>
                Número: {transportista.idDocument.number}
              </Text>
            </View>
          )}

          {images.idBackUrl && (
            <View style={styles.documentCard}>
              <Text style={styles.documentTitle}>DNI - Dorso</Text>
              <Image
                style={styles.documentImage}
                src={images.idBackUrl}
              />
            </View>
          )}

          {images.driverLicenseUrl && (
            <View style={styles.documentCard}>
              <Text style={styles.documentTitle}>Registro de Conducir - Frente</Text>
              <Image
                style={styles.documentImage}
                src={images.driverLicenseUrl}
              />
              {transportista.driverLicense?.expirationDate && (
                <Text style={styles.documentInfo}>
                  Vence: {formatDate(transportista.driverLicense.expirationDate)}
                </Text>
              )}
            </View>
          )}

          {images.driverLicenseBackUrl && (
            <View style={styles.documentCard}>
              <Text style={styles.documentTitle}>Registro de Conducir - Dorso</Text>
              <Image
                style={styles.documentImage}
                src={images.driverLicenseBackUrl}
              />
            </View>
          )}
        </View>

        <Text style={styles.footer}>
          Documento generado el {formatDate(new Date())} - Moove Logística
        </Text>
        <Text style={styles.pageNumber}>Página 2</Text>
      </Page>

      {/* Page 3: Vehicle Documents */}
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.title}>Documentos del Vehículo</Text>
            <Text style={styles.subtitle}>
              {transportista.firstName} {transportista.lastName}
            </Text>
          </View>
        </View>

        <View style={styles.documentGrid}>
          {images.vehicleRegistrationUrl && (
            <View style={styles.documentCard}>
              <Text style={styles.documentTitle}>Cédula Verde - Frente</Text>
              <Image
                style={styles.documentImage}
                src={images.vehicleRegistrationUrl}
              />
            </View>
          )}

          {images.vehicleRegistrationBackUrl && (
            <View style={styles.documentCard}>
              <Text style={styles.documentTitle}>Cédula Verde - Dorso</Text>
              <Image
                style={styles.documentImage}
                src={images.vehicleRegistrationBackUrl}
              />
            </View>
          )}

          {images.vehicleInspectionUrl && (
            <View style={styles.documentCard}>
              <Text style={styles.documentTitle}>VTV</Text>
              <Image
                style={styles.documentImage}
                src={images.vehicleInspectionUrl}
              />
              {transportista.vehicleInspection?.expirationDate && (
                <Text style={styles.documentInfo}>
                  Vence: {formatDate(transportista.vehicleInspection.expirationDate)}
                </Text>
              )}
            </View>
          )}

          {images.insurancePolicyUrl && (
            <View style={styles.documentCard}>
              <Text style={styles.documentTitle}>Póliza de Seguro</Text>
              <Image
                style={styles.documentImage}
                src={images.insurancePolicyUrl}
              />
              {transportista.insurancePolicy?.expirationDate && (
                <Text style={styles.documentInfo}>
                  Vence: {formatDate(transportista.insurancePolicy.expirationDate)}
                </Text>
              )}
            </View>
          )}
        </View>

        <Text style={styles.footer}>
          Documento generado el {formatDate(new Date())} - Moove Logística
        </Text>
        <Text style={styles.pageNumber}>Página 3</Text>
      </Page>

      {/* Page 4: Health & Permits */}
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.title}>Habilitaciones y Permisos</Text>
            <Text style={styles.subtitle}>
              {transportista.firstName} {transportista.lastName}
            </Text>
          </View>
        </View>

        <View style={styles.documentGrid}>
          {images.senasaUrl && (
            <View style={styles.documentCard}>
              <Text style={styles.documentTitle}>SENASA</Text>
              <Image
                style={styles.documentImage}
                src={images.senasaUrl}
              />
              {transportista.senasa?.expirationDate && (
                <Text style={styles.documentInfo}>
                  Vence: {formatDate(transportista.senasa.expirationDate)}
                </Text>
              )}
            </View>
          )}

          {images.healthCardUrl && (
            <View style={styles.documentCard}>
              <Text style={styles.documentTitle}>Libreta Sanitaria</Text>
              <Image
                style={styles.documentImage}
                src={images.healthCardUrl}
              />
              {transportista.healthCard?.expirationDate && (
                <Text style={styles.documentInfo}>
                  Vence: {formatDate(transportista.healthCard.expirationDate)}
                </Text>
              )}
            </View>
          )}

          {images.municipalPermitUrl && (
            <View style={styles.documentCard}>
              <Text style={styles.documentTitle}>Habilitación Municipal</Text>
              <Image
                style={styles.documentImage}
                src={images.municipalPermitUrl}
              />
              {transportista.municipalPermit?.expirationDate && (
                <Text style={styles.documentInfo}>
                  Vence: {formatDate(transportista.municipalPermit.expirationDate)}
                </Text>
              )}
            </View>
          )}

          {images.disinfectionCertUrl && (
            <View style={styles.documentCard}>
              <Text style={styles.documentTitle}>Certificado de Desinfección</Text>
              <Image
                style={styles.documentImage}
                src={images.disinfectionCertUrl}
              />
              {transportista.disinfectionCert?.expirationDate && (
                <Text style={styles.documentInfo}>
                  Vence: {formatDate(transportista.disinfectionCert.expirationDate)}
                </Text>
              )}
            </View>
          )}
        </View>

        <Text style={styles.footer}>
          Documento generado el {formatDate(new Date())} - Moove Logística
        </Text>
        <Text style={styles.pageNumber}>Página 4</Text>
      </Page>

      {/* Page 5: Vehicle Images (if any) */}
      {images.vehicleImages.filter(Boolean).length > 0 && (
        <Page size="A4" style={styles.page}>
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={styles.title}>Imágenes del Vehículo</Text>
              <Text style={styles.subtitle}>
                {transportista.firstName} {transportista.lastName}
              </Text>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Fotos del Vehículo ({images.vehicleImages.filter(Boolean).length})
            </Text>
            <View style={styles.vehicleGrid}>
              {images.vehicleImages.map((url, index) =>
                url ? (
                  <Image
                    key={index}
                    style={styles.vehicleImage}
                    src={url}
                  />
                ) : null
              )}
            </View>
          </View>

          <Text style={styles.footer}>
            Documento generado el {formatDate(new Date())} - Moove Logística
          </Text>
          <Text style={styles.pageNumber}>Página 5</Text>
        </Page>
      )}
    </Document>
  )
}

export async function generateTransportistaPDF(
  transportista: Transportista
): Promise<Blob> {
  // Pre-process images to base64 to avoid CORS issues
  const images = await processImages(transportista)
  const doc = <TransportistaPDF transportista={transportista} images={images} />
  const blob = await pdf(doc).toBlob()
  return blob
}

export function downloadPDF(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
