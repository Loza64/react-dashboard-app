export default interface Upload {
  id: number
  url: string
  secureUrl: string
  resourceType: string
  format: string
  originalFilename: string
  width: number | null
  height: number | null
  bytes: number | null
  tags: string[] | null
  blurhash: string | null
  placeholderUrl: string | null
}
