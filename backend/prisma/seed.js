import 'dotenv/config';
import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const travelerHash = await bcrypt.hash('DemoTraveler123!', 12);
  const adminHash = await bcrypt.hash('DemoAdmin123!', 12);

  const traveler = await prisma.user.upsert({
    where: { email: 'traveler@demo.safeway.dev' },
    update: {},
    create: {
      email: 'traveler@demo.safeway.dev',
      name: 'Demo Traveler',
      passwordHash: travelerHash,
      role: 'TRAVELER',
      isDemo: true,
    },
  });

  await prisma.user.upsert({
    where: { email: 'admin@demo.safeway.dev' },
    update: {},
    create: {
      email: 'admin@demo.safeway.dev',
      name: 'Demo Admin',
      passwordHash: adminHash,
      role: 'ADMIN',
      isDemo: true,
    },
  });

  const featuredDestinations = [
    {
      slug: 'tokyo-japan',
      name: 'Tokyo',
      countryName: 'Japan',
      isoCode: 'JP',
      stateDeptTag: 'JA',
      latitude: 35.6762,
      longitude: 139.6503,
      timezone: 'Asia/Tokyo',
      isFeatured: true,
      emergencyContactsJson: {
        sourceName: 'Japan National Tourism Organization / US State Dept',
        sourceUrl: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Japan.html',
        contacts: [
          { label: 'Police', number: '110' },
          { label: 'Fire & Ambulance', number: '119' },
          { label: 'Japan Visitor Hotline (24/7)', number: '+81-50-3816-2787' },
        ],
      },
      safetyChecklistJson: [
        'Register itinerary with your embassy or consulate before departure.',
        'Download an offline disaster & earthquake alert app (e.g., Safety tips by JNTO).',
        'Carry local emergency numbers (110 Police, 119 Medical/Fire) and passport copy.',
      ],
    },
    {
      slug: 'lisbon-portugal',
      name: 'Lisbon',
      countryName: 'Portugal',
      isoCode: 'PT',
      stateDeptTag: 'PO',
      latitude: 38.7223,
      longitude: -9.1393,
      timezone: 'Europe/Lisbon',
      isFeatured: true,
      emergencyContactsJson: {
        sourceName: 'European 112 / US State Dept',
        sourceUrl: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Portugal.html',
        contacts: [
          { label: 'General Emergency (Police, Fire, Medical)', number: '112' },
          { label: 'SNS 24 Health Line', number: '808 24 24 24' },
        ],
      },
      safetyChecklistJson: [
        'Save 112 for EU-wide police, fire, and ambulance dispatch.',
        'Keep valuables secured in crowded transit corridors and trams.',
        'Check wildfire & heat advisories during dry summer months.',
      ],
    },
    {
      slug: 'reykjavik-iceland',
      name: 'Reykjavik',
      countryName: 'Iceland',
      isoCode: 'IS',
      stateDeptTag: 'IC',
      latitude: 64.1466,
      longitude: -21.9426,
      timezone: 'Atlantic/Reykjavik',
      isFeatured: true,
      emergencyContactsJson: {
        sourceName: 'Icelandic 112 / SafeTravel.is',
        sourceUrl: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Iceland.html',
        contacts: [
          { label: 'National Emergency Line', number: '112' },
        ],
      },
      safetyChecklistJson: [
        'Monitor Icelandic Met Office & SafeTravel.is before highland or coastal drives.',
        'Check volcanic activity and road closure notices prior to excursions.',
        'Carry layered waterproof gear for rapid sub-arctic weather shifts.',
      ],
    },
    {
      slug: 'london-united-kingdom',
      name: 'London',
      countryName: 'United Kingdom',
      isoCode: 'GB',
      stateDeptTag: 'UK',
      latitude: 51.5072,
      longitude: -0.1276,
      timezone: 'Europe/London',
      isFeatured: true,
      emergencyContactsJson: {
        sourceName: 'UK Government / US State Dept',
        sourceUrl: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/UnitedKingdom.html',
        contacts: [
          { label: 'Emergency Services (Police, Fire, Ambulance)', number: '999' },
          { label: 'European Standard Emergency', number: '112' },
          { label: 'NHS Non-Emergency Medical', number: '111' },
        ],
      },
      safetyChecklistJson: [
        'Save 999 and 112 for UK emergency dispatch and 111 for NHS medical advice.',
        'Check UK ETA/passport entry validity before departure.',
        'Monitor Transport for London (TfL) notices and severe wind/flood warnings.',
      ],
    },
    {
      slug: 'bangkok-thailand',
      name: 'Bangkok',
      countryName: 'Thailand',
      isoCode: 'TH',
      stateDeptTag: 'TH',
      latitude: 13.7563,
      longitude: 100.5018,
      timezone: 'Asia/Bangkok',
      isFeatured: true,
      emergencyContactsJson: {
        sourceName: 'Tourism Authority of Thailand / US State Dept',
        sourceUrl: 'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Thailand.html',
        contacts: [
          { label: 'Tourist Police (English)', number: '1155' },
          { label: 'Police', number: '191' },
          { label: 'Medical Emergency', number: '1669' },
        ],
      },
      safetyChecklistJson: [
        'Save Tourist Police (1155) and Medical Emergency (1669) in your phone.',
        'Verify recommended vaccinations, dengue precautions, and water safety before arrival.',
        'Monitor monsoon flood advisories and heat-index guidance.',
      ],
    },
    {
      slug: 'new-york-united-states',
      name: 'New York',
      countryName: 'United States',
      isoCode: 'US',
      stateDeptTag: 'US',
      latitude: 40.7128,
      longitude: -74.006,
      timezone: 'America/New_York',
      isFeatured: true,
      emergencyContactsJson: {
        sourceName: 'NYC Emergency Management / USA.gov',
        sourceUrl: 'https://www.nyc.gov/site/em/index.page',
        contacts: [
          { label: 'Emergency (Police, Fire, Medical)', number: '911' },
          { label: 'NYC Non-Emergency & City Info', number: '311' },
        ],
      },
      safetyChecklistJson: [
        'Register for Notify NYC alerts for severe weather and transit disruptions.',
        'Keep emergency contacts (911 emergency, 311 city services) accessible offline.',
        'Verify health insurance coverage for US emergency medical care.',
      ],
    },
  ];

  const createdDestinations = [];
  for (const dest of featuredDestinations) {
    const upserted = await prisma.destination.upsert({
      where: { slug: dest.slug },
      update: dest,
      create: dest,
    });
    createdDestinations.push(upserted);
  }

  const existingTrips = await prisma.travelPlan.count({ where: { userId: traveler.id } });
  if (existingTrips === 0 && createdDestinations.length >= 2) {
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    await prisma.travelPlan.createMany({
      data: [
        {
          userId: traveler.id,
          destinationId: createdDestinations[0].id,
          title: '[Demo Trip] Tokyo Spring Research Visit',
          startDate: new Date(now + 10 * dayMs),
          endDate: new Date(now + 17 * dayMs),
          notes: 'Demo sample trip — verify local advisories before actual travel.',
        },
        {
          userId: traveler.id,
          destinationId: createdDestinations[1].id,
          title: '[Demo Trip] Lisbon Conference Week',
          startDate: new Date(now + 28 * dayMs),
          endDate: new Date(now + 33 * dayMs),
          notes: 'Demo sample trip for testing alerts and forecast checks.',
        },
      ],
    });
  }

  console.log('Seed completed: demo accounts, featured destinations, and demo trips ready.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
