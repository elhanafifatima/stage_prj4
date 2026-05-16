<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * Restores storefront demo clients with realistic Moroccan profiles (local/staging only).
 * Password for every seeded account (document in .env.example): BoutiqueMaroc2026!
 */
class MoroccanClientsSeeder extends Seeder
{
    public function run(): void
    {
        $password = Hash::make('BoutiqueMaroc2026!');

        $clients = [
            ['display_name' => 'Yasmine El Idrissi', 'email' => 'yasmine.elidrissi@securled-demo.ma', 'phone' => '+212 6 12 34 56 01', 'address' => '12 Rue Ibn Batouta, Maârif, Casablanca 20250'],
            ['display_name' => 'Omar Benali', 'email' => 'omar.benali@securled-demo.ma', 'phone' => '+212 6 12 34 56 02', 'address' => '45 Avenue Mohammed V, Rabat 10000'],
            ['display_name' => 'Fatima Zahra Alaoui', 'email' => 'fatima.alaoui@securled-demo.ma', 'phone' => '+212 6 12 34 56 03', 'address' => '8 Boulevard Zerktouni, Casablanca 20190'],
            ['display_name' => 'Mehdi Tazi', 'email' => 'mehdi.tazi@securled-demo.ma', 'phone' => '+212 6 12 34 56 04', 'address' => '3 Rue de la Liberté, Tanger 90000'],
            ['display_name' => 'Salma Cherkaoui', 'email' => 'salma.cherkaoui@securled-demo.ma', 'phone' => '+212 6 12 34 56 05', 'address' => '22 Avenue Hassan II, Fès 30000'],
            ['display_name' => 'Karim Fassi', 'email' => 'karim.fassi@securled-demo.ma', 'phone' => '+212 6 12 34 56 06', 'address' => '7 Rue Oqba, Marrakech 40000'],
            ['display_name' => 'Imane Berrada', 'email' => 'imane.berrada@securled-demo.ma', 'phone' => '+212 6 12 34 56 07', 'address' => '14 Place 16 Novembre, Oujda 60000'],
            ['display_name' => 'Hicham Mouline', 'email' => 'hicham.mouline@securled-demo.ma', 'phone' => '+212 6 12 34 56 08', 'address' => '9 Boulevard Anfa, Casablanca 20052'],
            ['display_name' => 'Nadia Sebti', 'email' => 'nadia.sebti@securled-demo.ma', 'phone' => '+212 6 12 34 56 09', 'address' => '31 Avenue des FAR, Agadir 80000'],
            ['display_name' => 'Rachid Amrani', 'email' => 'rachid.amrani@securled-demo.ma', 'phone' => '+212 6 12 34 56 10', 'address' => '5 Rue Tetouan, Tétouan 93000'],
            ['display_name' => 'Khadija Mansouri', 'email' => 'khadija.mansouri@securled-demo.ma', 'phone' => '+212 6 12 34 56 11', 'address' => '18 Avenue Allal Ben Abdellah, Salé 11000'],
            ['display_name' => 'Anas Bennani', 'email' => 'anas.bennani@securled-demo.ma', 'phone' => '+212 6 12 34 56 12', 'address' => '6 Rue Souika, Rabat 10020'],
            ['display_name' => 'Loubna El Harti', 'email' => 'loubna.elharti@securled-demo.ma', 'phone' => '+212 6 12 34 56 13', 'address' => '27 Boulevard Brahim Roudani, Casablanca 20330'],
            ['display_name' => 'Adil Ziani', 'email' => 'adil.ziani@securled-demo.ma', 'phone' => '+212 6 12 34 56 14', 'address' => '4 Avenue des Nations Unies, Kenitra 14000'],
            ['display_name' => 'Sanae Filali', 'email' => 'sanae.filali@securled-demo.ma', 'phone' => '+212 6 12 34 56 15', 'address' => '11 Rue de Yougoslavie, Casablanca 20000'],
            ['display_name' => 'Hamza Kettani', 'email' => 'hamza.kettani@securled-demo.ma', 'phone' => '+212 6 12 34 56 16', 'address' => '2 Rue Ibn Rochd, Meknès 50000'],
            ['display_name' => 'Meryem Jebli', 'email' => 'meryem.jebli@securled-demo.ma', 'phone' => '+212 6 12 34 56 17', 'address' => '9 Boulevard Pasteur, Casablanca 20250'],
            ['display_name' => 'Younes Rami', 'email' => 'younes.rami@securled-demo.ma', 'phone' => '+212 6 12 34 56 18', 'address' => '16 Avenue Hassan Ben Mehdi, El Jadida 24000'],
            ['display_name' => 'Houda Skalli', 'email' => 'houda.skalli@securled-demo.ma', 'phone' => '+212 6 12 34 56 19', 'address' => '21 Rue Sebou, Kénitra 14020'],
            ['display_name' => 'Bilal Ouardi', 'email' => 'bilal.ouardi@securled-demo.ma', 'phone' => '+212 6 12 34 56 20', 'address' => '8 Place du 9 Avril 1947, Tanger 90010'],
            ['display_name' => 'Aicha Benjelloun', 'email' => 'aicha.benjelloun@securled-demo.ma', 'phone' => '+212 6 12 34 56 21', 'address' => '13 Rue de la Poste, Safi 46000'],
            ['display_name' => 'Tarik El Mouden', 'email' => 'tarik.elmouden@securled-demo.ma', 'phone' => '+212 6 12 34 56 22', 'address' => '5 Avenue Mohammed VI, Laâyoune 70000'],
            ['display_name' => 'Soukaina Tadlaoui', 'email' => 'soukaina.tadlaoui@securled-demo.ma', 'phone' => '+212 6 12 34 56 23', 'address' => '30 Boulevard d\'Anfa, Casablanca 20053'],
            ['display_name' => 'Driss Lahlou', 'email' => 'driss.lahlou@securled-demo.ma', 'phone' => '+212 6 12 34 56 24', 'address' => '7 Rue Bab Agnaou, Marrakech 40030'],
            ['display_name' => 'Ghita Benkirane', 'email' => 'ghita.benkirane@securled-demo.ma', 'phone' => '+212 6 12 34 56 25', 'address' => '19 Avenue des Forces Armées Royales, Rabat 10100'],
            ['display_name' => 'Reda El Filali', 'email' => 'reda.elfilali@securled-demo.ma', 'phone' => '+212 6 12 34 56 26', 'address' => '4 Rue Talaa Kebira, Fès 30200'],
            ['display_name' => 'Ilham Zouhair', 'email' => 'ilham.zouhair@securled-demo.ma', 'phone' => '+212 6 12 34 56 27', 'address' => '12 Boulevard d\'Anfa, Casablanca 20052'],
            ['display_name' => 'Noureddine Hajji', 'email' => 'noureddine.hajji@securled-demo.ma', 'phone' => '+212 6 12 34 56 28', 'address' => '6 Avenue des Nations Unies, Mohammedia 28810'],
            ['display_name' => 'Samira Ouazzani', 'email' => 'samira.ouazzani@securled-demo.ma', 'phone' => '+212 6 12 34 56 29', 'address' => '25 Rue de Paris, Casablanca 20300'],
            ['display_name' => 'Zakaria Benbrahim', 'email' => 'zakaria.benbrahim@securled-demo.ma', 'phone' => '+212 6 12 34 56 30', 'address' => '3 Avenue Allal El Fassi, Nador 62000'],
        ];

        foreach ($clients as $i => $row) {
            $email = strtolower(trim($row['email']));
            $base = Str::slug($row['display_name'], '_');
            if ($base === '') {
                $base = 'client';
            }
            $username = $base.'_'.($i + 1);

            User::query()->updateOrCreate(
                ['email' => $email],
                [
                    'name' => $row['display_name'],
                    'display_name' => $row['display_name'],
                    'username' => $username,
                    'phone' => $row['phone'],
                    'address' => $row['address'],
                    'password' => $password,
                    'tier' => 'Professional',
                    'role' => 'client',
                    'recent_views' => [],
                    'activities' => [],
                    'reorder_prefs' => ['enabled' => false, 'intervalDays' => 60],
                    'refresh_token' => null,
                    'refresh_token_expires_at' => null,
                ]
            );
        }
    }
}
