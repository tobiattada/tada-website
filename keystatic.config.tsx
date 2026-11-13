import { config, collection, singleton, fields } from '@keystatic/core'
import { colorField, colorPickerField } from './src/lib/colorField'
import { cropImage, photoList } from './src/lib/cropImageField'
import { ketubahOrderField } from './src/lib/ketubahOrderField'
import { optionListField } from './src/lib/optionListField'

const layoutFields = (what: string, cols: '1' | '2' | '3' | '4') => ({
  columns: fields.select({
    label: `${what}: columns`,
    description: 'On tablets this drops to 2 columns and on phones to 1.',
    options: [
      { label: '1 column', value: '1' as const },
      { label: '2 columns', value: '2' as const },
      { label: '3 columns', value: '3' as const },
      { label: '4 columns', value: '4' as const },
    ],
    defaultValue: cols,
  }),
  shape: fields.select({
    label: `${what}: picture shape`,
    description: 'The pictures are cropped to this shape. Crop the title image to match for the best result.',
    options: [
      { label: 'Landscape 7:5', value: '7/5' as const },
      { label: 'Landscape 3:2', value: '3/2' as const },
      { label: 'Wide 16:9', value: '16/9' as const },
      { label: 'Square 1:1', value: '1/1' as const },
      { label: 'Portrait 4:5', value: '4/5' as const },
      { label: 'Tall portrait 2:3', value: '2/3' as const },
    ],
    defaultValue: '7/5',
  }),
})

const faqItems = () =>
  fields.array(
    fields.object({
      question: fields.text({ label: 'Question' }),
      answer: fields.text({ label: 'Answer', multiline: true, description: 'Press Enter twice to start a new paragraph.' }),
    }),
    { label: 'Questions (drag to reorder)', itemLabel: (p) => p.fields.question.value || 'Question' },
  )

const projectImage = (label: string, defaultShape: 'orig' | 'tile' = 'orig') =>
  cropImage({
    label,
    directory: 'public/images/projects',
    publicPath: '/images/projects/',
    defaultShape,
  })

const personalizationOptions = (label: string, description: string) =>
  fields.array(
    fields.object({
      title: fields.text({
        label: 'Title',
        description: 'e.g. Free Personalization — We Add Your Names & Wedding Date',
      }),
      badge: fields.text({ label: 'Badge (optional)', description: 'A small label such as Recommended.' }),
      description: fields.text({ label: 'Description', multiline: true }),
      price: fields.number({
        label: 'Extra cost (USD)',
        description: 'Leave empty if this option is free.',
        validation: { min: 0 },
      }),
      preselected: fields.checkbox({ label: 'Selected by default', defaultValue: false }),
    }),
    {
      label,
      description,
      itemLabel: (p) => p.fields.title.value || 'Option',
    },
  )

const imageSlot = (label: string) =>
  fields.object(
    {
      image: projectImage('Image'),
      background: colorField({
        label: 'Background colour',
        defaultValue: 'none',
        allowNone: true,
      }),
      fill: fields.checkbox({
        label: 'Image fills the whole panel',
        description: 'Untick to leave a margin around the image inside its coloured panel.',
        defaultValue: false,
      }),
    },
    { label },
  )

// On the live site edits are saved to GitHub (so they work from any device and republish the site).
// On this computer they are saved to local files. To try GitHub mode locally, start the dev server
// with PUBLIC_KEYSTATIC_STORAGE=github.
const useGithub = import.meta.env.PROD || import.meta.env.PUBLIC_KEYSTATIC_STORAGE === 'github'

export default config({
  storage: useGithub
    ? { kind: 'github', repo: { owner: 'tobiattada', name: 'tada-website' } }
    : { kind: 'local' },
  ui: {
    brand: {
      name: 'Site editor',
      mark: ({ colorScheme }) => (
        <img
          src="/tada-logo.svg"
          alt="TADA!"
          height={26}
          style={{ filter: colorScheme === 'dark' ? 'invert(1) brightness(1.1)' : undefined }}
        />
      ),
    },
    navigation: {
      'Design Work': ['projects', 'categories', 'homepage', 'services', 'designFaq'],
      Shop: ['weddingsPage', 'ketubahs', 'ketubahPage', 'invitations', 'invitationsPage', 'weddingsAbout', 'weddingsProcess', 'weddingsFaq'],
      Pages: ['splitPage', 'about', 'contactSection'],
      Settings: ['site', 'siteColors', 'palette'],
    },
  },

  collections: {
    categories: collection({
      label: 'Categories',
      slugField: 'name',
      path: 'src/content/categories/*',
      format: { data: 'yaml' },
      schema: {
        name: fields.slug({
          name: {
            label: 'Category name',
            description: 'Becomes a filter button on the Design Work page, e.g. Branding, Website, Packaging.',
          },
        }),
      },
    }),
    projects: collection({
      label: 'Projects',
      slugField: 'title',
      path: 'src/content/projects/*',
      previewUrl: '/work/{slug}',
      format: { data: 'yaml' },
      columns: ['title'],
      schema: {
        title: fields.slug({ name: { label: 'Project name' } }),
        published: fields.checkbox({
          label: 'Show on the website',
          description: 'Untick to keep this project as a draft.',
          defaultValue: true,
        }),
        categories: fields.multiRelationship({
          label: 'Categories',
          description:
            'Shown under the name as "Branding + Website", and used for the filter buttons on the Design Work page. Pick several. To add a new one, open Categories in the menu.',
          collection: 'categories',
        }),
        tileColor: colorField({
          label: 'Tile colour',
          description: 'Background of the project tile on the home page.',
          defaultValue: 'purple',
        }),
        accent: colorField({
          label: 'Accent colour',
          description: 'Highlight colour for the headline and labels on this project page.',
          defaultValue: '#17a8a4',
        }),
        cover: projectImage('Tile image', 'tile'),
        headline: fields.text({
          label: 'Headline',
          description:
            'Put *one asterisk* around words to highlight in the accent colour, and **two asterisks** around words to make darker. e.g. **Brand identity** for *Raise the Bar*, a non-profit in Camden, NJ',
          multiline: true,
        }),
        description: fields.text({
          label: 'Description',
          description: 'Press Enter twice to start a new paragraph.',
          multiline: true,
        }),
        industriesLabel: fields.text({
          label: 'Industry heading',
          description: 'The small heading above the industry on the project page. Leave empty to use "Industries".',
        }),
        industries: fields.text({ label: 'Industry' }),
        servicesLabel: fields.text({
          label: 'Services heading',
          description: 'The small heading above the list of services. Leave empty to use "Services".',
        }),
        services: fields.array(fields.text({ label: 'Service' }), {
          label: 'Services',
          itemLabel: (p) => p.value || 'Service',
        }),
        website: fields.url({ label: 'Website link (optional)' }),
        spacedGrid: fields.checkbox({
          label: 'Space out and round the images',
          description:
            'On: 20px between the images and rounded corners on every image. Off: the images touch, with square corners on full-bleed ones.',
          defaultValue: true,
        }),
        layout: fields.blocks(
          {
            single: {
              label: 'One image (full width)',
              itemLabel: (p) => `One image: ${p.fields.image.value?.filename ?? 'no image yet'}`,
              schema: imageSlot('Image'),
            },
            double: {
              label: 'Two images side by side',
              itemLabel: (p) => `Two images: ${p.fields.left.fields.image.value?.filename ?? '…'} + ${p.fields.right.fields.image.value?.filename ?? '…'}`,
              schema: fields.object({
                left: imageSlot('Left image'),
                right: imageSlot('Right image'),
              }),
            },
          },
          {
            label: 'Image layout',
            description:
              'Build the page from top to bottom. Add a row, choose one image or two side by side, and drag rows to reorder.',
          },
        ),
      },
    }),

    ketubahs: collection({
      label: 'Ketubahs',
      slugField: 'title',
      path: 'src/content/ketubahs/*',
      previewUrl: '/ketubahs/{slug}',
      format: { data: 'yaml' },
      columns: ['title', 'price'],
      schema: {
        title: fields.slug({ name: { label: 'Name' } }),
        available: fields.checkbox({
          label: 'Available to buy',
          description: 'Untick to hide it from the shop.',
          defaultValue: true,
        }),
        price: fields.number({
          label: 'Starting price (USD)',
          description: 'Only used when there are no sizes at all. Otherwise the shop page shows "From" the lowest size price.',
          validation: { min: 0 },
        }),
        sizes: optionListField({
          label: 'Sizes and prices (this ketubah only)',
          description:
            'Leave empty to use the standard sizes from the Ketubah shop page. Add sizes here, or copy the standard ones and edit them, to replace the standard ones for this ketubah.',
          source: 'sizes',
          labelName: 'Size',
          labelHint: 'e.g. 20 x 20 in',
          priceName: 'Price (USD)',
          priceRequired: true,
        }),
        languageOptions: optionListField({
          label: 'Text languages (this ketubah only)',
          description:
            'Leave empty to use the standard languages from the Ketubah shop page. The first one is selected by default.',
          source: 'languages',
          labelName: 'Language',
          labelHint: 'e.g. Hebrew + English',
          priceName: 'Extra cost (USD)',
        }),
        personalization: personalizationOptions(
          'Personalization options',
          "Large choice cards shown on this ketubah's page. Leave empty to use the standard options from the Ketubah shop page.",
        ),
        tileColor: colorField({
          label: 'Tile colour',
          defaultValue: 'blush',
        }),
        cover: cropImage({
          label: 'Title image',
          description:
            'The picture on this ketubah\'s tile on the shop page. Leave empty to use the first photo below.',
          directory: 'public/images/ketubahs',
          publicPath: '/images/ketubahs/',
          defaultShape: 'tile',
        }),
        photos: photoList({
          label: 'Photos on the ketubah page',
          description:
            'The first one is the big photo when the page opens, and the tile picture if there is no title image. Add several at once, then use the arrows to reorder.',
          directory: 'public/images/ketubahs',
          publicPath: '/images/ketubahs/',
        }),
        description: fields.text({ label: 'Description', multiline: true }),
        leadTime: fields.text({
          label: 'Lead time',
          description: 'e.g. Ships in 3–4 weeks',
          defaultValue: 'Ships in 3–4 weeks',
        }),
      },
    }),
    invitations: collection({
      label: 'Wedding invitations',
      slugField: 'title',
      path: 'src/content/invitations/*',
      previewUrl: '/invitations/{slug}',
      format: { data: 'yaml' },
      columns: ['title', 'price'],
      schema: {
        title: fields.slug({ name: { label: 'Name' } }),
        available: fields.checkbox({
          label: 'Show on the website',
          description: 'Untick to hide it.',
          defaultValue: true,
        }),
        price: fields.number({
          label: 'Starting price (USD, optional)',
          description: 'Shown as "From $X". Leave empty to show no price.',
          validation: { min: 0 },
        }),
        tileColor: colorField({
          label: 'Tile colour',
          defaultValue: 'blush',
        }),
        cover: cropImage({
          label: 'Title image',
          description: "The picture on this invitation's tile. Leave empty to use the first photo below.",
          directory: 'public/images/invitations',
          publicPath: '/images/invitations/',
          defaultShape: 'tile',
        }),
        photos: photoList({
          label: 'Photos on the invitation page',
          description:
            'The first one is the big photo when the page opens, and the tile picture if there is no title image. Add several at once, then use the arrows to reorder.',
          directory: 'public/images/invitations',
          publicPath: '/images/invitations/',
        }),
        description: fields.text({ label: 'Description', multiline: true }),
        leadTime: fields.text({
          label: 'Details line',
          description: 'A short line under the name, e.g. Printed in 2–3 weeks',
        }),
      },
    }),
  },

  singletons: {
    homepage: singleton({
      label: 'Home page: heading and work order',
      path: 'src/content/homepage',
      previewUrl: '/',
      format: { data: 'yaml' },
      schema: {
        warningTitle: fields.text({ label: 'Intro heading', defaultValue: 'Warning!' }),
        warningSubtitle: fields.text({
          label: 'Intro line',
          defaultValue: '[ the following content may be graphic ]',
        }),
        featured: fields.array(fields.relationship({ label: 'Project', collection: 'projects' }), {
          label: 'Projects on the home page (drag to reorder)',
          description: 'The first ones show first. Everything else is found through the "View All Work" button.',
          itemLabel: (p) => p.value ?? 'Choose a project',
        }),
        more: fields.array(fields.relationship({ label: 'Project', collection: 'projects' }), {
          label: 'More projects, after the home page ones (drag to reorder)',
          description: 'Shown on the Work page after the home page projects. Anything not listed anywhere appears last, A to Z.',
          itemLabel: (p) => p.value ?? 'Choose a project',
        }),
        workColumns: layoutFields('Design Work page tiles', '3').columns,
        workShape: layoutFields('Design Work page tiles', '3').shape,
        showMarried: fields.checkbox({
          label: 'Show the "Getting married?" section',
          description: 'The tinted band above the contact section at the bottom of the home page.',
          defaultValue: true,
        }),
        marriedHeading: fields.text({ label: '"Getting married?" heading', defaultValue: 'Getting married?' }),
        marriedText: fields.text({
          label: '"Getting married?" line',
          defaultValue: 'Custom ketubahs, designed for your day',
        }),
        marriedButtonLabel: fields.text({ label: '"Getting married?" button text', defaultValue: 'Explore ketubahs' }),
        marriedButtonLink: fields.text({
          label: '"Getting married?" button link',
          description: 'A page on this site such as /ketubahs, or a full web address.',
          defaultValue: '/ketubahs',
        }),
      },
    }),

    splitPage: singleton({
      label: 'Home page (Design / Art boxes)',
      path: 'src/content/splitpage',
      previewUrl: '/',
      format: { data: 'yaml' },
      schema: {
        designHeading: fields.text({ label: 'Left box: heading', defaultValue: 'Design' }),
        designText: fields.text({ label: 'Left box: line under the heading', defaultValue: 'Web, Print, and More' }),
        designButton: fields.text({ label: 'Left box: button text', defaultValue: 'View work' }),
        designLink: fields.text({
          label: 'Left box: link',
          description: 'A page on this site such as /all-projects, or a full web address.',
          defaultValue: '/all-projects',
        }),
        designColor: colorField({ label: 'Left box: colour', description: 'Text turns light or dark automatically.', defaultValue: '#e8dfd0' }),
        designPreview1: cropImage({
          label: 'Left box: preview picture 1',
          description: 'Shown when the box is hovered (computers only). Leave empty to use your first home page project.',
          directory: 'public/images/landing',
          publicPath: '/images/landing/',
          defaultShape: 'tile',
        }),
        designPreview2: cropImage({
          label: 'Left box: preview picture 2',
          description: 'Leave empty to use your second home page project.',
          directory: 'public/images/landing',
          publicPath: '/images/landing/',
          defaultShape: 'tile',
        }),
        artHeading: fields.text({ label: 'Right box: heading', defaultValue: 'Art' }),
        artText: fields.text({ label: 'Right box: line under the heading', defaultValue: 'Ketubahs & wedding design' }),
        artButton: fields.text({ label: 'Right box: button text', defaultValue: 'Explore' }),
        artLink: fields.text({
          label: 'Right box: link',
          description: 'A page on this site such as /weddings, or a full web address.',
          defaultValue: '/weddings',
        }),
        artColor: colorField({ label: 'Right box: colour', defaultValue: 'charcoal' }),
        artPreview1: cropImage({
          label: 'Right box: preview picture 1',
          description: 'Shown when the box is hovered (computers only). Leave empty to use your first ketubah.',
          directory: 'public/images/landing',
          publicPath: '/images/landing/',
          defaultShape: 'tile',
        }),
        artPreview2: cropImage({
          label: 'Right box: preview picture 2',
          description: 'Leave empty to use your first invitation.',
          directory: 'public/images/landing',
          publicPath: '/images/landing/',
          defaultShape: 'tile',
        }),
        symbol: fields.text({ label: 'Symbol between the boxes (optional)', description: 'Leave empty for none.', defaultValue: '' }),
      },
    }),

    contactSection: singleton({
      label: 'Contact section',
      path: 'src/content/contact-section',
      previewUrl: '/',
      format: { data: 'yaml' },
      schema: {
        heading: fields.text({ label: 'Heading', defaultValue: "Let's Make Some Magic!" }),
        line: fields.text({ label: 'Line above the email', defaultValue: 'Contact us at' }),
        email: fields.text({
          label: 'Email shown',
          description: 'Leave empty to use the contact email in Site settings.',
        }),
      },
    }),

    weddingsPage: singleton({
      label: 'Weddings page',
      path: 'src/content/weddingspage',
      previewUrl: '/weddings',
      format: { data: 'yaml' },
      schema: {
        heading: fields.text({ label: 'Heading', defaultValue: 'Weddings' }),
        subheading: fields.text({ label: 'Subheading', defaultValue: 'Custom designed for your wedding day' }),
        intro: fields.text({ label: 'Intro paragraph (optional)', multiline: true }),
        background: colorField({
          label: 'Page background colour',
          description: 'Keep it dark, because the text on this page is light.',
          defaultValue: '#181a23',
        }),
        columns: layoutFields('Weddings tiles', '2').columns,
        shape: layoutFields('Weddings tiles', '2').shape,
        quoteHeading: fields.text({ label: 'Custom quote heading', defaultValue: 'Get a Custom Quote' }),
        quoteText: fields.text({ label: 'Custom quote text', multiline: true }),
      },
    }),

    invitationsPage: singleton({
      label: 'Invitations order',
      path: 'src/content/invitationspage',
      previewUrl: '/weddings#invitations',
      format: { data: 'yaml' },
      schema: {
        order: ketubahOrderField({
          label: 'Order on the Weddings page',
          description: 'Use the arrows to move an invitation up or down. Hidden invitations are not listed.',
          source: 'invitations',
        }),
      },
    }),

    ketubahPage: singleton({
      label: 'Ketubah settings',
      path: 'src/content/ketubahpage',
      previewUrl: '/weddings',
      format: { data: 'yaml' },
      schema: {
        standardSizes: fields.array(
          fields.object({
            label: fields.text({ label: 'Size', description: 'e.g. 20 x 20 in' }),
            price: fields.number({ label: 'Price (USD)', validation: { isRequired: true, min: 0 } }),
          }),
          {
            label: 'Standard sizes and prices',
            description:
              'Used on every ketubah that does not have its own sizes. To change one design, add sizes on that ketubah and they replace these.',
            itemLabel: (p) => `${p.fields.label.value || 'Size'} — $${p.fields.price.value ?? ''}`,
          },
        ),
        standardLanguages: fields.array(
          fields.object({
            label: fields.text({ label: 'Language', description: 'e.g. Hebrew, English, Hebrew + English' }),
            price: fields.number({
              label: 'Extra cost (USD)',
              description: 'Leave empty if there is no extra cost.',
              validation: { min: 0 },
            }),
          }),
          {
            label: 'Standard text languages',
            description:
              'Used on every ketubah that does not have its own text languages. The first one is selected by default.',
            itemLabel: (p) =>
              `${p.fields.label.value || 'Language'}${p.fields.price.value ? ` + $${p.fields.price.value}` : ''}`,
          },
        ),
        shippingFee: fields.number({
          label: 'Shipping fee (USD)',
          description: 'Charged once per order at checkout. Leave empty for free shipping. Set this before taking real orders.',
          validation: { min: 0 },
        }),
        shippingCountries: fields.text({
          label: 'Countries you ship to',
          description: 'Two-letter country codes separated by commas, e.g. US, CA, IL.',
          defaultValue: 'US',
        }),
        personalizationHeading: fields.text({
          label: 'Personalization heading',
          defaultValue: 'Personalization Options',
        }),
        personalization: personalizationOptions(
          'Standard personalization options',
          'Used on every ketubah that does not have its own personalization options.',
        ),
        disclaimer: fields.text({
          label: 'Disclaimer (shown on every ketubah)',
          description:
            'Appears under the Buy now button on every ketubah page. Press Enter twice to start a new paragraph. Leave empty to hide it.',
          multiline: true,
        }),
        order: ketubahOrderField({
          label: 'Order in the shop',
          description: 'Use the arrows to move a ketubah up or down. This is the order on the Ketubahs page. Hidden ketubahs are not listed.',
        }),
      },
    }),

    services: singleton({
      label: 'Design: Services page',
      path: 'src/content/services',
      previewUrl: '/design/services',
      format: { data: 'yaml' },
      schema: {
        heading: fields.text({ label: 'Headline', description: 'The title at the top of the Services page.', defaultValue: 'Services' }),
        intro: fields.text({ label: 'Line under the headline', multiline: true }),
        items: fields.array(
          fields.object({
            title: fields.text({ label: 'Service' }),
            description: fields.text({ label: 'Description', multiline: true }),
          }),
          { label: 'Services (drag to reorder)', itemLabel: (p) => p.fields.title.value || 'Service' },
        ),
        processHeading: fields.text({ label: 'Process heading', defaultValue: 'How we do it' }),
        processIntro: fields.text({ label: 'Process intro', multiline: true }),
        process: fields.array(
          fields.object({
            title: fields.text({ label: 'Title' }),
            quote: fields.text({ label: 'Pull quote (optional)' }),
            text: fields.text({ label: 'Text', multiline: true }),
          }),
          { label: 'Process steps (drag to reorder)', itemLabel: (p) => p.fields.title.value || 'Step' },
        ),
      },
    }),

    designFaq: singleton({
      label: 'Design: FAQ page',
      path: 'src/content/design-faq',
      previewUrl: '/design/faq',
      format: { data: 'yaml' },
      schema: {
        heading: fields.text({ label: 'Headline', defaultValue: 'FAQ' }),
        intro: fields.text({ label: 'Line under the headline', multiline: true }),
        items: faqItems(),
      },
    }),

    weddingsAbout: singleton({
      label: 'Weddings: About the Art page',
      path: 'src/content/weddings-about',
      previewUrl: '/weddings/about',
      format: { data: 'yaml' },
      schema: {
        heading: fields.text({ label: 'Headline', defaultValue: 'About the Art' }),
        subheading: fields.text({ label: 'Line under the headline', multiline: true }),
        image: cropImage({
          label: 'Picture (optional)',
          directory: 'public/images/weddings',
          publicPath: '/images/weddings/',
        }),
        body: fields.text({ label: 'Text', description: 'Press Enter twice to start a new paragraph.', multiline: true }),
      },
    }),

    weddingsProcess: singleton({
      label: 'Weddings: Ordering page',
      path: 'src/content/weddings-process',
      previewUrl: '/weddings/process',
      format: { data: 'yaml' },
      schema: {
        heading: fields.text({ label: 'Headline', defaultValue: 'Ordering' }),
        intro: fields.text({ label: 'Line under the headline', multiline: true }),
        steps: fields.array(
          fields.object({
            title: fields.text({ label: 'Step' }),
            text: fields.text({ label: 'Text', multiline: true }),
          }),
          { label: 'Steps (drag to reorder)', itemLabel: (p) => p.fields.title.value || 'Step' },
        ),
      },
    }),

    weddingsFaq: singleton({
      label: 'Weddings: FAQ page',
      path: 'src/content/weddings-faq',
      previewUrl: '/weddings/faq',
      format: { data: 'yaml' },
      schema: {
        heading: fields.text({ label: 'Headline', defaultValue: 'FAQ' }),
        intro: fields.text({ label: 'Line under the headline', multiline: true }),
        items: faqItems(),
      },
    }),

    about: singleton({
      label: 'About page',
      path: 'src/content/about',
      previewUrl: '/about',
      format: { data: 'yaml' },
      schema: {
        title: fields.text({ label: 'Headline', description: 'The big title at the top of the page.', defaultValue: 'About' }),
        heading: fields.text({ label: 'Line under the headline', multiline: true }),
        body: fields.text({
          label: 'Intro text',
          description: 'Press Enter twice to start a new paragraph.',
          multiline: true,
        }),
        testimonial: fields.object(
          {
            quote: fields.text({ label: 'Quote', multiline: true }),
            name: fields.text({ label: 'Name' }),
            role: fields.text({ label: 'Role', description: 'e.g. branding client' }),
          },
          { label: 'Testimonial' },
        ),
      },
    }),

    palette: singleton({
      label: 'Colour palette',
      path: 'src/content/palette',
      format: { data: 'yaml' },
      schema: {
        colors: fields.array(
          fields.object({
            name: fields.text({ label: 'Name' }),
            hex: colorPickerField({ label: 'Colour' }),
          }),
          {
            label: 'Saved colours (drag to reorder)',
            description:
              'These appear as swatches wherever you choose a colour. You can also pick any other colour with the + button, without saving it here.',
            itemLabel: (p) => `${p.fields.name.value || 'Colour'}  ${p.fields.hex.value}`,
          },
        ),
      },
    }),

    siteColors: singleton({
      label: 'Site colours',
      path: 'src/content/site-colors',
      previewUrl: '/',
      format: { data: 'yaml' },
      schema: {
        accent: colorField({
          label: 'Accent colour',
          description:
            'The main highlight colour across the whole site: selected options, badges, links, focus outlines. Individual projects keep their own accent. Saved after you publish.',
          defaultValue: '#17a8a4',
        }),
        background: colorField({
          label: 'Page background',
          description: 'The background behind every page. Keep it light so the text stays readable.',
          defaultValue: '#f6f1ea',
        }),
      },
    }),
    site: singleton({
      label: 'Site settings',
      path: 'src/content/site',
      previewUrl: '/',
      format: { data: 'yaml' },
      schema: {
        logo: fields.image({
          label: 'Logo',
          description: 'Shown in the middle of the header. SVG or PNG with a transparent background works best. Leave empty to keep the current logo.',
          directory: 'public/images/logo',
          publicPath: '/images/logo/',
        }),
        logoHover: fields.image({
          label: 'Logo on hover',
          description: 'The logo fades to this one when the mouse is over it (computers only). Leave empty to keep the current one.',
          directory: 'public/images/logo',
          publicPath: '/images/logo/',
        }),
        favicon: fields.image({
          label: 'Browser tab icon (favicon)',
          description: 'The small icon in the browser tab. A square PNG or SVG works best (at least 128 x 128). Leave empty to use the logo.',
          directory: 'public/images/logo',
          publicPath: '/images/logo/',
        }),
        email: fields.text({ label: 'Contact email', defaultValue: 'tobi@tadagraphicdesign.com' }),
        instagram: fields.url({ label: 'Instagram link' }),
        linkedin: fields.url({ label: 'LinkedIn link' }),
        facebook: fields.url({ label: 'Facebook link' }),
      },
    }),
  },
})
