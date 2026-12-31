import { Document, Page, Text, View, StyleSheet, Image, Link, Path, Svg } from '@react-pdf/renderer'
import { LOGO_PATHS, LOGO_VIEW_BOX, type LogoTone } from '@/components/brand/logo-paths'
import { DOCUMENTS, SECTIONS } from '@/config/documents'
import { VEHICLE_PHOTOS, VEHICLE_SIZES } from '@/config/vehicles'
import type { Transportista } from '@/types/transportista'
import type { CarrierPdfGroup } from './carrier-pdf-options'
import { formatDate, getExpirationStatus } from './date-utils'
import { getExpiration, readPath } from './documents'
import { getTransportistaStatus, getTransportistaStatusLabel } from './utils'


const LOGO_COLORS: Record<LogoTone, string> = {
  ink: '#161a14',
  lime: '#8ccb3a',
  face: '#a5dd58',
  tagline: '#5b625a',
}

const styles = StyleSheet.create({
  page: { padding: 30, paddingBottom: 48, fontFamily: 'Helvetica', color: '#161616' },
  header: { marginBottom: 20, borderBottom: '2 solid #d6f99d', paddingBottom: 12 },
  logo: { width: 152, height: 44, marginBottom: 8 },
  title: { fontSize: 20, fontWeight: 'bold', marginBottom: 5 },
  subtitle: { fontSize: 13, color: '#575d55' },
  profile: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20 },
  photo: { width: 68, height: 68, borderRadius: 34, objectFit: 'cover' },
  profileInfo: { flex: 1, gap: 4 },
  name: { fontSize: 18, fontWeight: 'bold' },
  pill: { alignSelf: 'flex-start', fontSize: 8, padding: '3 6', borderRadius: 4 },
  location: { maxWidth: '34%', flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 5 },
  line: { fontSize: 9, color: '#575d55' },
  section: { marginBottom: 13 },
  sectionTitle: { fontSize: 11, fontWeight: 'bold', backgroundColor: '#f3f5f0', padding: 7, marginBottom: 7 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 5, padding: '3 6' },
  rowLabel: { fontSize: 9, width: 142, color: '#575d55' },
  rowValue: { fontSize: 9, flex: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 10, rowGap: 10 },
  card: { width: '48.8%', border: '1 solid #e0e0e0', borderRadius: 4, padding: 8, gap: 5 },
  cardTitle: { fontSize: 9, fontWeight: 'bold' },
  imageFrame: { height: 194, justifyContent: 'center', backgroundColor: '#f8f9f7' },
  image: { width: '100%', height: '100%', objectFit: 'contain' },
  smallImage: { height: 132 },
  vehicleImage: { width: '100%', height: 126, objectFit: 'contain', backgroundColor: '#f8f9f7' },
  footer: { position: 'absolute', bottom: 20, left: 30, right: 30, borderTop: '1 solid #eeeeee', paddingTop: 8, fontSize: 7, color: '#777777' },
  pageNumber: { position: 'absolute', bottom: 20, right: 30, fontSize: 8, color: '#777777' },
  attachment: { fontSize: 10, color: '#245512', alignSelf: 'center' },
})

const valid = { backgroundColor: '#d4edda', color: '#155724' }
const warning = { backgroundColor: '#fff3cd', color: '#725800' }
const statusColors = { enabled: valid, pending: warning, inactive: { backgroundColor: '#e9ecef', color: '#424a50' } }
const expirationStyles = {
  valid: { label: 'Vigente', colors: valid },
  warning: { label: 'Por vencer', colors: warning },
  critical: { label: 'Crítico', colors: { backgroundColor: '#ffe5d0', color: '#964205' } },
  expired: { label: 'Vencido', colors: { backgroundColor: '#f8d7da', color: '#721c24' } },
}

export type PdfAsset = { image: string } | { attachment: string }
export type Assets = Map<string, PdfAsset>
type DocumentCard = { key: string; title: string; asset: PdfAsset; details?: string; compact: boolean }

function imageOf(asset: PdfAsset | undefined) {
  return asset && 'image' in asset ? asset.image : undefined
}

function Footer() {
  return (
    <>
      <Text style={styles.footer} fixed>Documento generado el {formatDate(new Date())} - Moove Logística</Text>
      <Text style={styles.pageNumber} fixed render={({ pageNumber }) => `Página ${pageNumber}`} />
    </>
  )
}

function Header({ title, name }: { title: string; name?: string }) {
  return (
    <View style={styles.header} fixed>
      {name ? (
        <>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{name}</Text>
        </>
      ) : (
        <>
          <Svg style={styles.logo} viewBox={LOGO_VIEW_BOX}>
            {LOGO_PATHS.map(({ tone, d }) => <Path key={d} d={d} fill={LOGO_COLORS[tone]} />)}
          </Svg>
          <Text style={styles.subtitle}>{title}</Text>
        </>
      )}
    </View>
  )
}

function VehiclePhotoCards({ photos }: { photos: { title: string; image: string }[] }) {
  return (
    <View style={styles.grid}>
      {photos.map(({ title, image }) => (
        <View key={title} style={styles.card} wrap={false}>
          <Text style={styles.cardTitle}>{title}</Text>
          <Image style={styles.vehicleImage} src={image} />
        </View>
      ))}
    </View>
  )
}

export function TransportistaPDF({ carrier, assets, groups }: { carrier: Transportista; assets: Assets; groups: Set<CarrierPdfGroup> }) {
  const name = `${carrier.firstName} ${carrier.lastName}`
  const status = getTransportistaStatus(carrier)
  const showStatus = groups.has('statusAndLocality')
  const showDocuments = groups.has('documents')
  const photo = imageOf(assets.get('photoUrl'))
  const read = (path: string) => readPath(carrier, path)
  const vehicle = groups.has('vehicle') ? carrier.vehicle : undefined
  const expirations = showDocuments ? DOCUMENTS.flatMap((definition) => {
    const date = getExpiration(definition, read)
    return date ? [{ documentLabel: definition.label, date, ...expirationStyles[getExpirationStatus(date)] }] : []
  }) : []

  const classifiedPhotos = VEHICLE_PHOTOS.flatMap(({ key, label }) => {
    const image = imageOf(assets.get(`vehiclePhotos.${key}`))
    return image ? [{ key, title: label, image }] : []
  })
  const coverPhotos = ['side', 'front'].flatMap((key) => classifiedPhotos.filter((photo) => photo.key === key))
  const otherPhotos = [
    ...classifiedPhotos.filter(({ key }) => key === 'rear' || key === 'cargo'),
    ...(carrier.vehicleImages?.urls ?? []).flatMap((_, index) => {
      const image = imageOf(assets.get(`legacy-${index}`))
      return image ? [{ title: `Foto anterior ${index + 1}`, image }] : []
    }),
  ]

  const documents = (section: (typeof SECTIONS)[number]['key']): DocumentCard[] => DOCUMENTS.flatMap((definition) => {
    if (definition.section !== section || definition.key === 'photo') return []
    return definition.files.flatMap((slot) => {
      const asset = assets.get(slot.path)
      if (!asset) return []
      const date = getExpiration(definition, read)
      const isPrimary = slot === definition.files[0]
      return [{
        key: slot.path,
        title: definition.files.length > 1 ? `${definition.label} · ${slot.label}` : definition.label,
        asset,
        details: isPrimary && date ? `Vence: ${formatDate(date)}` : undefined,
        compact: slot.frames[0] === 'card',
      }]
    })
  })

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Header title="Ficha del transportista" />
        <View style={styles.profile}>
          {photo && <Image style={styles.photo} src={photo} />}
          <View style={styles.profileInfo}>
            {showStatus && (
              <Text style={[styles.pill, status === 'habilitado' ? statusColors.enabled : status === 'inactivo' ? statusColors.inactive : statusColors.pending]}>
                {getTransportistaStatusLabel(status)}
              </Text>
            )}
            <Text style={styles.name}>{name}</Text>
            {showDocuments && <Text style={styles.line}>DNI: {carrier.idDocument.number}</Text>}
            {groups.has('contact') && carrier.phone && <Text style={styles.line}>Teléfono: +54 {carrier.phone}</Text>}
          </View>
          {showStatus && carrier.address?.locality && (
            <View style={styles.location}>
              <Svg width={11} height={13} viewBox="0 0 24 24">
                <Path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z" stroke="#386522" strokeWidth={2} fill="none" />
              </Svg>
              <Text style={styles.line}>{carrier.address.locality}</Text>
            </View>
          )}
        </View>
        {vehicle && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Datos del vehículo</Text>
            {[
              ['Marca', vehicle.brand],
              ['Modelo', vehicle.model],
              ['Tamaño', VEHICLE_SIZES[vehicle.size]],
              ['Año', vehicle.year],
              ['Patente', vehicle.plate],
            ].map(([label, value]) => (
              <View key={label} style={styles.row}><Text style={styles.rowLabel}>{label}</Text><Text style={styles.rowValue}>{value}</Text></View>
            ))}
          </View>
        )}
        {expirations.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Estado de documentación</Text>
            {expirations.map(({ documentLabel, date, colors, label }) => (
              <View key={documentLabel} style={styles.row}>
                <Text style={styles.rowLabel}>{documentLabel}</Text>
                <Text style={styles.rowValue}>Vence: {formatDate(date)}</Text>
                <Text style={[styles.pill, colors]}>{label}</Text>
              </View>
            ))}
          </View>
        )}
        {coverPhotos.length > 0 && (
          <View style={styles.section} wrap={false}>
            <Text style={styles.sectionTitle}>Fotos del vehículo</Text>
            <VehiclePhotoCards photos={coverPhotos} />
          </View>
        )}
        <Footer />
      </Page>

      {showDocuments && SECTIONS.map(({ key, label }) => {
        const cards = documents(key)
        return cards.length > 0 && (
          <Page key={key} size="A4" style={styles.page}>
            <Header title={key === 'vehicle' ? 'Documentos del vehículo' : label} name={name} />
            <View style={styles.grid}>
              {cards.map(({ key: path, title, asset, compact, details }) => (
                <View key={path} style={styles.card} wrap={false}>
                  <Text style={styles.cardTitle}>{title}</Text>
                  <View style={styles.imageFrame}>
                    {'image' in asset
                      ? <Image style={compact ? [styles.image, styles.smallImage] : styles.image} src={asset.image} />
                      : <Link style={styles.attachment} src={asset.attachment}>Abrir archivo PDF</Link>}
                  </View>
                  {details && <Text style={styles.line}>{details}</Text>}
                </View>
              ))}
            </View>
            <Footer />
          </Page>
        )
      })}

      {otherPhotos.length > 0 && (
        <Page size="A4" style={styles.page}>
          <Header title="Más fotos del vehículo" name={name} />
          <VehiclePhotoCards photos={otherPhotos} />
          <Footer />
        </Page>
      )}
    </Document>
  )
}
