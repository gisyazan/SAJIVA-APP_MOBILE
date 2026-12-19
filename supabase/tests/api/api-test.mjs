// SAJIVA | API test end-to-end lewat supabase-js (untuk tugas "API testing").
// Syarat: migration 1-6 sudah jalan dan "Confirm email" dimatikan di Auth settings.
// Jalankan:  SUPABASE_URL=... SUPABASE_ANON_KEY=... npm test
import { createClient } from '@supabase/supabase-js'

const URL = process.env.SUPABASE_URL
const KEY = process.env.SUPABASE_ANON_KEY
if (!URL || !KEY) { console.error('Isi SUPABASE_URL dan SUPABASE_ANON_KEY'); process.exit(1) }

const newClient = () => createClient(URL, KEY, { auth: { persistSession: false, autoRefreshToken: false } })
const stamp = Date.now()
let passed = 0, failed = 0

function check(name, cond, extra = '') {
  if (cond) { passed++; console.log('  PASS', name) }
  else { failed++; console.log('  FAIL', name, extra) }
}

async function signUp(client, email, meta) {
  const { data, error } = await client.auth.signUp({ email, password: 'Password123!', options: { data: meta } })
  if (error) throw new Error(`signUp ${email}: ${error.message}`)
  if (!data.session) throw new Error('Tidak ada session. Matikan "Confirm email" di Authentication > Providers > Email.')
  return data.user
}

console.log('\n[1] Auth + profile + vendor otomatis')
const seller = newClient()
const sellerUser = await signUp(seller, `seller${stamp}@example.com`, { full_name: 'Seller Uji', role: 'seller', nama_toko: `Warung Uji ${stamp}` })
const { data: prof } = await seller.from('profiles').select('role, full_name').eq('id', sellerUser.id).single()
check('profile dibuat, role seller', prof?.role === 'seller')
const { data: vendor, error: vErr } = await seller.from('vendors').select('*').eq('owner_id', sellerUser.id).single()
check('vendor otomatis dibuat dari nama_toko', !!vendor, vErr?.message)

console.log('\n[2] Vendor management')
const { error: upErr } = await seller.from('vendors').update({ city: 'Bandung', address: 'Jl. Dago', latitude: -6.9175, longitude: 107.6191 }).eq('id', vendor.id)
check('seller update vendor sendiri', !upErr, upErr?.message)
const { data: v2 } = await seller.from('vendors').select('location').eq('id', vendor.id).single()
check('kolom location terisi dari lat/lng', !!v2?.location)
const { error: stErr } = await seller.from('vendors').update({ status: 'suspended' }).eq('id', vendor.id)
check('seller TIDAK bisa ubah status vendor', !!stErr)

console.log('\n[3] Product CRUD + stok')
const { data: cats } = await seller.from('categories').select('id').limit(1)
const { data: prod, error: pErr } = await seller.from('products')
  .insert({ vendor_id: vendor.id, category_id: cats?.[0]?.id ?? null, name: `Nasi Uji ${stamp}`, price: 15000, stock: 5 }).select().single()
check('insert produk', !!prod, pErr?.message)
const { error: negErr } = await seller.from('products').update({ stock: -1 }).eq('id', prod.id)
check('stok negatif ditolak', !!negErr)
const { error: ed } = await seller.from('products').update({ price: 16000 }).eq('id', prod.id)
check('update produk', !ed, ed?.message)

console.log('\n[4] Upload gambar')
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')
const path = `${sellerUser.id}/uji-${stamp}.png`
const { error: upl } = await seller.storage.from('product-images').upload(path, png, { contentType: 'image/png' })
check('upload ke folder sendiri', !upl, upl?.message)
const { error: uplOther } = await seller.storage.from('product-images').upload(`00000000-0000-0000-0000-000000000000/x-${stamp}.png`, png, { contentType: 'image/png' })
check('upload ke folder user lain ditolak', !!uplOther)
const { data: pub } = seller.storage.from('product-images').getPublicUrl(path)
const { error: imgUpd } = await seller.from('products').update({ image_url: pub.publicUrl }).eq('id', prod.id)
check('simpan image_url ke produk', !imgUpd, imgUpd?.message)

console.log('\n[5] Search + lokasi (anon / publik)')
const anon = newClient()
const { data: found, error: sErr } = await anon.rpc('search_products', { p_query: 'nasi uji', p_lat: -6.9, p_lng: 107.6, p_radius_m: 20000 })
check('search_products menemukan produk', found?.some(r => r.id === prod.id), sErr?.message)
check('distance_m terisi', found?.find(r => r.id === prod.id)?.distance_m != null)
const { data: far } = await anon.rpc('search_products', { p_query: 'nasi uji', p_lat: 0, p_lng: 0, p_radius_m: 1000 })
check('filter radius bekerja', (far ?? []).length === 0)
const { data: near } = await anon.rpc('nearby_vendors', { p_lat: -6.9175, p_lng: 107.6191, p_radius_m: 1000 })
check('nearby_vendors', near?.some(v => v.id === vendor.id))
const { data: anonProfiles } = await anon.from('profiles').select('id')
check('anon tidak bisa baca profiles', (anonProfiles ?? []).length === 0)

console.log('\n[6] Keamanan buyer')
const buyer = newClient()
const buyerUser = await signUp(buyer, `buyer${stamp}@example.com`, { full_name: 'Buyer Uji', role: 'buyer' })
const { data: upd } = await buyer.from('products').update({ price: 1 }).eq('id', prod.id).select()
check('buyer tidak bisa update produk orang lain', (upd ?? []).length === 0)
const { error: insErr } = await buyer.from('products').insert({ vendor_id: vendor.id, name: 'Hack', price: 1, stock: 1 })
check('buyer tidak bisa insert produk', !!insErr)
const { error: admErr } = await buyer.from('profiles').update({ role: 'admin' }).eq('id', buyerUser.id)
check('buyer tidak bisa jadi admin', !!admErr)
const { data: others } = await buyer.from('profiles').select('id')
check('buyer hanya lihat profile sendiri', (others ?? []).length === 1)

console.log('\n[7] Bersih-bersih')
await seller.storage.from('product-images').remove([path])
await seller.from('products').delete().eq('id', prod.id)
console.log('  (akun uji seller/buyer tetap ada, hapus manual di Authentication > Users bila perlu)')

console.log(`\nHasil: ${passed} lulus, ${failed} gagal`)
process.exit(failed ? 1 : 0)
