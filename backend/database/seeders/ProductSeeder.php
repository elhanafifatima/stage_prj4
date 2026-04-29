<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use App\Services\CategoryProductImageService;
use Illuminate\Database\Seeder;

class ProductSeeder extends Seeder
{
    public function run(): void
    {
        /** @var CategoryProductImageService $imageService */
        $imageService = app(CategoryProductImageService::class);
        $imageService->resetRotationState();

        Product::query()->delete();
        Category::query()->delete();

        $categoryMeta = [
            'surveillance_cameras' => ['slug' => 'surveillance_cameras', 'name' => 'Surveillance Cameras', 'catalog_category' => 'surveillance_cameras', 'seed_category' => 'surveillance_cameras'],
            'cinema_lenses' => ['slug' => 'cinema_lenses', 'name' => 'Cinema Lenses', 'catalog_category' => 'cinema_lenses', 'seed_category' => 'cinema_lenses'],
            'sensor_modules' => ['slug' => 'sensor_modules', 'name' => 'Sensor Modules', 'catalog_category' => 'sensor_modules', 'seed_category' => 'sensor_modules'],
            'storage_devices' => ['slug' => 'storage_devices', 'name' => 'Storage Devices', 'catalog_category' => 'storage_devices', 'seed_category' => 'storage_devices'],
        ];

        foreach ($categoryMeta as $slug => $meta) {
            Category::query()->create([
                'name' => $meta['name'],
                'slug' => $slug,
            ]);
        }

        $rows = array_merge(
            $this->securityCameras($categoryMeta['surveillance_cameras'], $imageService),
            $this->dvrNvrSystems($categoryMeta['surveillance_cameras'], $imageService),
            $this->accessControl($categoryMeta['sensor_modules'], $imageService),
            $this->networkingEquipment($categoryMeta['sensor_modules'], $imageService),
            $this->storageDevices($categoryMeta['storage_devices'], $imageService),
        );

        foreach ($rows as $row) {
            Product::query()->create($row);
        }
    }

    /**
     * @return list<array<string,mixed>>
     */
    private function securityCameras(array $meta, CategoryProductImageService $imageService): array
    {
        return $this->makeRows($meta, [
            ['Hikvision DS-2CD2387G2-LU ColorVu Turret Camera', 'Hikvision', 289.00, 36, '8MP turret camera with ColorVu low-light imaging and built-in deterrence lighting.'],
            ['Hikvision DS-2CD2T87G2H-LISU Smart Hybrid Light Bullet', 'Hikvision', 319.00, 28, 'Long-range hybrid-light bullet camera with AcuSense analytics for perimeter protection.'],
            ['Hikvision DS-2DE7A432IW-AEB 4MP PTZ', 'Hikvision', 1199.00, 12, '32x optical zoom PTZ for large outdoor sites and critical infrastructure monitoring.'],
            ['Hikvision DS-2CD2147G2-SU 4MP Dome Camera', 'Hikvision', 259.00, 40, 'Compact vandal-resistant dome camera for retail and office deployments.'],
            ['Hikvision DS-2CD2067G2-LU 6MP Mini Bullet', 'Hikvision', 249.00, 34, '6MP compact bullet with full-time color capture and active strobe response.'],
            ['Dahua IPC-HDW3849H-AS-PV Full-Color Eyeball', 'Dahua', 235.00, 45, '4K full-color eyeball camera with smart dual illuminators for night scenes.'],
            ['Dahua IPC-HFW3849T1-AS-PV Active Deterrence Bullet', 'Dahua', 259.00, 31, 'Active deterrence bullet camera with AI event filtering and voice warnings.'],
            ['Dahua SD5A432XA-HNR 4MP WizSense PTZ', 'Dahua', 1090.00, 10, 'Outdoor PTZ with intelligent tracking and 32x zoom for campus environments.'],
            ['Dahua IPC-HDBW5442E-ZE Motorized Dome', 'Dahua', 459.00, 22, 'Varifocal dome camera for high-traffic entrances and controlled interior zones.'],
            ['Dahua IPC-HDW5442TM-AS-LED 4MP Full-Color', 'Dahua', 399.00, 19, 'Professional full-color surveillance camera for 24/7 low-light operation.'],
            ['Axis P3245-LV Dome Camera', 'Axis', 699.00, 16, 'Premium 2MP dome with forensic WDR and robust analytics for enterprise security.'],
            ['Axis M3116-LVE Indoor/Outdoor Fixed Dome', 'Axis', 529.00, 18, 'Compact fixed dome with IK10/IP66 rating for mixed indoor-outdoor use.'],
            ['Axis Q6215-LE PTZ Network Camera', 'Axis', 3999.00, 4, 'High-end PTZ with laser focus and long-distance IR for mission-critical surveillance.'],
            ['Axis P1468-LE Bullet Camera', 'Axis', 879.00, 14, '8MP bullet camera with deep learning support for perimeter and parking lots.'],
            ['Axis M4308-PLE Panoramic Camera', 'Axis', 1199.00, 7, '12MP panoramic dome camera for broad-area coverage with minimal blind spots.'],
            ['Bosch NBE-7703-AL 4K Bullet Camera', 'Bosch', 990.00, 9, '4K intelligent bullet camera optimized for industrial and logistics sites.'],
            ['Bosch NDE-5704-AL FLEXIDOME', 'Bosch', 829.00, 11, 'Indoor/outdoor dome with IVA Pro analytics for proactive event detection.'],
            ['Bosch AUTODOME IP starlight 5100i PTZ', 'Bosch', 2890.00, 5, 'Enterprise PTZ camera with starlight performance and intelligent object tracking.'],
            ['UNV IPC2328SB-DZK-I0 8MP Bullet Camera', 'Uniview', 279.00, 24, 'Cost-effective 8MP bullet for SMB deployments and perimeter protection.'],
            ['UNV IPC3618SB-ADF28KM-I0 Turret Camera', 'Uniview', 249.00, 27, 'Turret camera delivering sharp imaging and IR coverage for storefront security.'],
        ], $imageService);
    }

    /**
     * @return list<array<string,mixed>>
     */
    private function dvrNvrSystems(array $meta, CategoryProductImageService $imageService): array
    {
        return $this->makeRows($meta, [
            ['Hikvision DS-7732NXI-I4/S 32-Channel NVR', 'Hikvision', 1399.00, 10, 'Enterprise NVR with AcuSense deep learning and RAID-ready architecture.'],
            ['Hikvision DS-7616NXI-K2 16-Channel NVR', 'Hikvision', 599.00, 18, 'Compact 16-channel NVR designed for branch offices and SMB installations.'],
            ['Hikvision DS-7608NI-K2/8P 8-Channel PoE NVR', 'Hikvision', 429.00, 22, 'Integrated PoE NVR reducing installation time for smaller camera sites.'],
            ['Hikvision iDS-7208HQHI-M1/S Turbo HD DVR', 'Hikvision', 319.00, 20, '8-channel DVR supporting HDTVI and intelligent perimeter protection.'],
            ['Hikvision iDS-7216HQHI-M2/S 16-Channel DVR', 'Hikvision', 489.00, 14, '16-channel hybrid DVR for analog migration with AI-powered search.'],
            ['Dahua DHI-NVR5216-16P-I 16-Channel NVR', 'Dahua', 899.00, 13, 'AI-enabled NVR with built-in PoE and efficient video analytics indexing.'],
            ['Dahua DHI-NVR4232-4KS2/L 32-Channel NVR', 'Dahua', 749.00, 12, '32-channel 4K NVR suitable for warehouse and campus surveillance.'],
            ['Dahua DHI-XVR5216AN-I3 WizSense XVR', 'Dahua', 529.00, 15, 'Hybrid XVR for analog and IP convergence in phased modernization projects.'],
            ['Dahua DHI-NVR4108HS-8P-4KS3 8-Channel NVR', 'Dahua', 359.00, 25, 'Entry-level 8-channel NVR with integrated PoE and remote management.'],
            ['Dahua DHI-NVR608H-128-XI 128-Channel NVR', 'Dahua', 4699.00, 3, 'Large-scale central NVR for city surveillance and multi-site operations.'],
            ['Uniview NVR302-16S2-P16 16-Channel NVR', 'Uniview', 579.00, 17, 'Reliable PoE NVR platform for medium-size commercial installations.'],
            ['Uniview NVR301-08S3-P8 8-Channel NVR', 'Uniview', 349.00, 21, 'Compact NVR appliance with quick deployment workflow for installers.'],
            ['Uniview NVR304-32E2 32-Channel NVR', 'Uniview', 939.00, 9, 'Scalable 32-channel recorder for retail chains and office complexes.'],
            ['Axis Camera Station S1216 Rack Recorder', 'Axis', 2299.00, 6, 'Preconfigured recording server for Axis camera deployments and VMS integration.'],
            ['Axis Camera Station S2208 Appliance', 'Axis', 1799.00, 8, 'Turnkey recorder appliance for rapid enterprise video rollout.'],
            ['Bosch DIVAR IP all-in-one 5000 16CH', 'Bosch', 2599.00, 5, 'All-in-one recording and management appliance for high-availability environments.'],
            ['Bosch DIVAR IP 7000 64CH', 'Bosch', 5799.00, 2, 'High-capacity enterprise recorder for complex security operations.'],
            ['Hanwha QRN-820S 8-Channel NVR', 'Hanwha Vision', 459.00, 19, '8-channel NVR optimized for SMB camera ecosystems and remote access.'],
            ['Hanwha XRN-1620SB1 16-Channel NVR', 'Hanwha Vision', 989.00, 11, 'Professional 16-channel network video recorder with advanced search tools.'],
            ['Hanwha SRN-1673S 16-Channel NVR', 'Hanwha Vision', 1199.00, 7, 'Rack-ready NVR solution for education and municipal surveillance projects.'],
        ], $imageService);
    }

    /**
     * @return list<array<string,mixed>>
     */
    private function accessControl(array $meta, CategoryProductImageService $imageService): array
    {
        return $this->makeRows($meta, [
            ['Hikvision DS-K1T341AMF Face Recognition Terminal', 'Hikvision', 529.00, 16, 'Face and card access terminal for office entry control and attendance.'],
            ['Hikvision DS-K2604 4-Door Access Controller', 'Hikvision', 449.00, 14, 'Central controller for 4-door access with anti-passback support.'],
            ['Hikvision DS-KH6320-WTE1 Indoor Station', 'Hikvision', 239.00, 22, 'IP intercom indoor station for apartment and gated community entry.'],
            ['Hikvision DS-KV8113-WME1 Villa Door Station', 'Hikvision', 279.00, 18, 'Outdoor door station with card unlock and remote app integration.'],
            ['Hikvision DS-K1107AM Mifare Card Reader', 'Hikvision', 89.00, 60, 'Secure Mifare reader for controlled entry lanes and office doors.'],
            ['Dahua DHI-ASI7213Y-V3 Face Recognition Terminal', 'Dahua', 579.00, 13, 'AI-powered access terminal with mask and liveness detection support.'],
            ['Dahua DHI-ASC1204B-S 4-Door Controller', 'Dahua', 399.00, 17, 'Four-door access controller for scalable enterprise access architecture.'],
            ['Dahua DHI-VTO2202F-P-S2 IP Villa Door Station', 'Dahua', 259.00, 21, 'Slim IP door station with dual camera and app-based remote unlock.'],
            ['Dahua DHI-ASR1100A Card Reader', 'Dahua', 74.00, 72, 'Compact RFID reader for interior secure points and utility rooms.'],
            ['Dahua DHI-ARD2231-W2 Wireless Door Detector', 'Dahua', 55.00, 80, 'Wireless magnetic detector for intrusion and access status monitoring.'],
            ['ZKTeco SpeedFace V5L Biometric Terminal', 'ZKTeco', 499.00, 15, 'Multi-biometric access terminal for offices, schools, and campuses.'],
            ['ZKTeco C3-400 Four Door Access Controller', 'ZKTeco', 339.00, 20, 'Reliable four-door panel with SDK support for custom integrations.'],
            ['ZKTeco KR602E Proximity Reader', 'ZKTeco', 69.00, 90, 'External proximity reader for secure indoor and covered outdoor use.'],
            ['Suprema BioEntry W2 Fingerprint Reader', 'Suprema', 799.00, 9, 'Enterprise biometric reader with robust weather resistance and IP67 rating.'],
            ['Suprema CoreStation Access Controller', 'Suprema', 1499.00, 6, 'High-performance centralized access controller for large facilities.'],
            ['Ubiquiti UniFi Access Reader Pro', 'Ubiquiti', 299.00, 26, 'Premium UniFi reader with integrated camera and touch display.'],
            ['Ubiquiti UniFi Access Hub', 'Ubiquiti', 249.00, 30, 'Door hub for unified card-based entry and cloud-managed access policies.'],
            ['Akuvox A02S Smart Door Phone', 'Akuvox', 219.00, 28, 'Compact SIP door intercom for SMB and residential projects.'],
            ['Akuvox R20A SIP Doorphone', 'Akuvox', 269.00, 19, 'PoE-enabled SIP door station for modern office building entrances.'],
            ['Comelit 6741W Mini Handsfree Monitor', 'Comelit', 199.00, 24, 'Handsfree monitor for integrated video intercom and door release systems.'],
        ], $imageService);
    }

    /**
     * @return list<array<string,mixed>>
     */
    private function networkingEquipment(array $meta, CategoryProductImageService $imageService): array
    {
        return $this->makeRows($meta, [
            ['Ubiquiti UniFi Switch USW-24-PoE', 'Ubiquiti', 449.00, 20, '24-port managed PoE switch for surveillance and enterprise edge networks.'],
            ['Ubiquiti UniFi Switch Pro 48 PoE', 'Ubiquiti', 1099.00, 9, 'High-density PoE switching for camera backbones and multi-floor deployments.'],
            ['Ubiquiti UniFi Dream Machine Pro', 'Ubiquiti', 449.00, 14, 'Integrated security gateway and network controller appliance.'],
            ['Ubiquiti UniFi U6 Pro Access Point', 'Ubiquiti', 179.00, 42, 'WiFi 6 access point for reliable coverage in business environments.'],
            ['Ubiquiti EdgeRouter 4', 'Ubiquiti', 229.00, 26, 'Performance router for branch offices and segmented surveillance networks.'],
            ['TP-Link TL-SG3428MP JetStream PoE Switch', 'TP-Link', 499.00, 18, 'L2+ managed PoE switch supporting VLAN and static routing.'],
            ['TP-Link ER7206 Omada VPN Router', 'TP-Link', 169.00, 35, 'Multi-WAN VPN router for centralized SMB network management.'],
            ['TP-Link EAP650 AX3000 Access Point', 'TP-Link', 159.00, 33, 'Ceiling-mount WiFi 6 AP for offices, showrooms, and retail floors.'],
            ['TP-Link TL-SG2210MP 8-Port PoE Switch', 'TP-Link', 219.00, 29, 'Compact managed PoE switch ideal for small camera clusters.'],
            ['TP-Link MC220L Gigabit Media Converter', 'TP-Link', 39.00, 75, 'Copper-to-fiber conversion for extending surveillance network distance.'],
            ['MikroTik CRS328-24P-4S+RM PoE Switch', 'MikroTik', 589.00, 11, 'Robust switch platform with 24 PoE ports and 10G uplinks.'],
            ['MikroTik hEX S Router', 'MikroTik', 89.00, 58, 'Cost-effective router for branch segmentation and camera subnet routing.'],
            ['MikroTik RB4011iGS+RM Router', 'MikroTik', 249.00, 21, 'High-throughput edge router with 10G SFP+ uplink capability.'],
            ['MikroTik cAP ax Wireless Access Point', 'MikroTik', 139.00, 37, 'WiFi 6 access point for modern office and retail network refresh projects.'],
            ['Cisco CBS350-24P-4G Managed Switch', 'Cisco', 899.00, 8, 'Business-class managed PoE switch with strong security controls.'],
            ['Cisco RV340 Dual WAN Gigabit VPN Router', 'Cisco', 329.00, 15, 'Dual-WAN VPN router suitable for resilient SMB operations.'],
            ['Netgear GS728TPv2 Smart PoE Switch', 'Netgear', 479.00, 17, 'Smart-managed PoE switch for access layer camera and VoIP traffic.'],
            ['Netgear WAX620 WiFi 6 Access Point', 'Netgear', 199.00, 27, 'High-performance business AP with enterprise-grade roaming support.'],
            ['D-Link DGS-1210-28MP PoE Switch', 'D-Link', 429.00, 19, 'Managed PoE switch designed for camera and access-control infrastructures.'],
            ['D-Link DIR-X5460 AX5400 Router', 'D-Link', 239.00, 23, 'High-speed router for surveillance remote access and bandwidth-heavy sites.'],
        ], $imageService);
    }

    /**
     * @return list<array<string,mixed>>
     */
    private function storageDevices(array $meta, CategoryProductImageService $imageService): array
    {
        return $this->makeRows($meta, [
            ['Seagate SkyHawk 4TB Surveillance HDD', 'Seagate', 109.00, 55, '24/7 surveillance drive optimized for DVR/NVR write-heavy workloads.'],
            ['Seagate SkyHawk 8TB Surveillance HDD', 'Seagate', 189.00, 43, 'Reliable 8TB surveillance HDD for multi-channel recording systems.'],
            ['Seagate SkyHawk 12TB AI HDD', 'Seagate', 289.00, 24, 'AI-ready surveillance drive for large-scale analytics-enabled deployments.'],
            ['Seagate Exos X18 16TB Enterprise HDD', 'Seagate', 359.00, 18, 'Enterprise-grade HDD for high-capacity archive and recorder pools.'],
            ['Seagate IronWolf Pro 10TB NAS HDD', 'Seagate', 279.00, 20, 'NAS drive for secure on-prem retention and continuous operation.'],
            ['Western Digital WD Purple 4TB Surveillance HDD', 'Western Digital', 105.00, 58, 'WD Purple drive for continuous recording in SMB surveillance systems.'],
            ['Western Digital WD Purple 8TB Surveillance HDD', 'Western Digital', 179.00, 44, 'High-endurance drive designed for 24/7 video security workloads.'],
            ['Western Digital WD Purple Pro 12TB', 'Western Digital', 299.00, 22, 'Pro surveillance drive for AI-enabled NVR environments and deep retention.'],
            ['Western Digital WD Red Plus 6TB NAS HDD', 'Western Digital', 159.00, 31, 'NAS-ready storage for edge recording and backup rotation.'],
            ['Western Digital Ultrastar DC HC550 16TB', 'Western Digital', 369.00, 14, 'Data center class storage for large evidence and archive repositories.'],
            ['Toshiba S300 4TB Surveillance HDD', 'Toshiba', 99.00, 52, 'Surveillance-focused HDD for dependable recording in 24/7 systems.'],
            ['Toshiba S300 8TB Surveillance HDD', 'Toshiba', 175.00, 37, '8TB surveillance disk for medium and large NVR configurations.'],
            ['Toshiba MG10 20TB Enterprise HDD', 'Toshiba', 499.00, 9, 'High-capacity enterprise storage drive for long-term video retention.'],
            ['Samsung 870 EVO 1TB SATA SSD', 'Samsung', 119.00, 48, 'Solid-state storage for recorder OS caching and rapid system response.'],
            ['Samsung 990 PRO 2TB NVMe SSD', 'Samsung', 229.00, 29, 'High-speed NVMe for VMS servers requiring responsive indexing performance.'],
            ['Crucial MX500 1TB SATA SSD', 'Crucial', 84.00, 46, 'Reliable SATA SSD for appliance boot and lightweight analytics workloads.'],
            ['Crucial P3 Plus 2TB NVMe SSD', 'Crucial', 129.00, 34, 'Affordable PCIe NVMe SSD for modern recording workstations.'],
            ['Synology HAT3310 8TB NAS HDD', 'Synology', 219.00, 27, 'NAS drive validated for Synology retention and playback environments.'],
            ['Synology SAT5210 960GB Enterprise SSD', 'Synology', 329.00, 16, 'Enterprise SSD for high write endurance in recorder and VMS nodes.'],
            ['Kingston DC600M 960GB Data Center SSD', 'Kingston', 269.00, 19, 'Mixed-use SSD for reliable transaction and metadata workloads.'],
        ], $imageService);
    }

    /**
     * @param  array{name:string,catalog_category:string,seed_category:string,slug:string}  $meta
     * @param  list<array{0:string,1:string,2:float,3:int,4:string}>  $products
     * @return list<array<string,mixed>>
     */
    private function makeRows(array $meta, array $products, CategoryProductImageService $imageService): array
    {
        $rows = [];
        foreach ($products as $index => [$name, $brand, $price, $stock, $shortDescription]) {
            $skuBase = preg_replace('/[^A-Z0-9]+/', '-', strtoupper($brand.'-'.$name));
            $skuBase = trim((string) $skuBase, '-');
            $imagePath = $imageService->assignForProduct($meta['seed_category']);
            $rows[] = [
                'sku' => substr($skuBase, 0, 36).'-'.str_pad((string) ($index + 1), 2, '0', STR_PAD_LEFT),
                'name' => $name,
                'short_description' => $shortDescription,
                'description' => $shortDescription,
                'price' => (float) $price,
                'stock' => (int) $stock,
                'stock_quantity' => (int) $stock,
                'category' => $meta['name'],
                'category_key' => $meta['slug'],
                'category_id' => $meta['slug'],
                'catalog_category' => $meta['catalog_category'],
                'image_url' => $imagePath,
                'images' => [$imagePath],
                'image_filename' => null,
                'brand' => $brand,
                'rating' => 4.7,
                'warehouse' => 'WH-01',
                'warehouse_row' => 'R-'.(($index % 10) + 1),
                'warehouse_section' => 'SEC-'.(($index % 20) + 1),
            ];
        }

        return $rows;
    }
}

