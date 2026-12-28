import { config, collection, singleton, fields } from '@keystatic/core'
import { colorField, colorPickerField } from './src/lib/colorField'
import { cropImage, photoList } from './src/lib/cropImageField'
import { layoutRows } from './src/lib/layoutField'
import { ketubahOrderField } from './src/lib/ketubahOrderField'
import { orderListField } from './src/lib/orderListField'
import { radioField } from './src/lib/radioField'
import { optionListField } from './src/lib/optionListField'

// The tags from Art: Text tags, as a tick list. Read when the site builds, so a brand-new tag appears here after the next update.
const tagFiles = import.meta.glob('./src/content/text-tags/*.yaml', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
const optionsFrom = (files: Record<string, string>) =>
  Object.entries(files)
    .map(([path, raw]) => ({
      value: path.replace(/^.*\//, '').replace(/\.yaml$/, ''),
      label: (/^name:\s*(.*)$/m.exec(raw)?.[1] ?? '').trim().replace(/^(['"])(.*)\1$/, '$2'),
    }))
    .filter((o) => o.label)
    .sort((a, b) => a.label.localeCompare(b.label))
const textTagOptions = optionsFrom(tagFiles)
const categoryFiles = import.meta.glob('./src/content/text-categories/*.yaml', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
const textCategoryOptions = optionsFrom(categoryFiles)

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

// The show / hide switch at the top of every page's settings.
const showPage = (goesTo: string, label = 'Show this page', extra = '') =>
  fields.checkbox({
    label,
    description: `Untick to take the page out of the menus and send anyone who visits it to ${goesTo}.${extra ? ` ${extra}` : ''}`,
    defaultValue: true,
  })

const buttonList = (label: string, description: string) =>
  fields.array(
    fields.object({
      label: fields.text({ label: 'Button text', validation: { isRequired: true } }),
      link: fields.text({
        label: 'Link',
        description: 'A page on this site like /design/services or /art, or a full address like https://example.com.',
        validation: { isRequired: true },
      }),
    }),
    { label, description, itemLabel: (props) => props.fields.label.value || 'Button' },
  )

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
      Art: ['weddingsPage', 'ketubahs', 'ketubahPage', 'invitations', 'invitationsPage', 'weddingsAbout', 'weddingsProcess', 'weddingsFaq', 'ketubahQuestionnaire', 'textCategories', 'textCategoryOrder', 'textTags'],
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
    textCategories: collection({
      label: 'Art: Text categories',
      slugField: 'name',
      path: 'src/content/text-categories/*',
      format: { data: 'yaml' },
      columns: ['name', 'group'],
      schema: {
        name: fields.slug({
          name: {
            label: 'Category name',
            description: 'For example Orthodox, Egalitarian or Interfaith. Pick a category on each text in Art: Ketubah questionnaire.',
          },
        }),
        group: fields.select({
          label: 'Where it belongs',
          description: 'Which first choice in the questionnaire leads to this category. Only under Explore all keeps it out of the suggestions.',
          options: [
            { label: 'Traditional', value: 'trad' },
            { label: 'Modern', value: 'modern' },
            { label: 'Interfaith / Inclusive', value: 'inclusive' },
            { label: 'Only under Explore all', value: 'browse' },
          ],
          defaultValue: 'modern',
        }),
      },
    }),
    textTags: collection({
      label: 'Art: Text tags',
      slugField: 'name',
      path: 'src/content/text-tags/*',
      format: { data: 'yaml' },
      columns: ['name'],
      schema: {
        name: fields.slug({
          name: {
            label: 'Tag',
            description: 'Shown as a checkbox on the "Tell me more" screen when a text in that group has this tag. For example Equal, mutual promises or Poetic and lyrical.',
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
        layout: layoutRows(
          fields.blocks(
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
          {
            label: 'Image layout',
            description: 'Each row is one image or two side by side. Use Up / Down to reorder, Edit to change the pictures, background or fill.',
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
        buttons: buttonList('Buttons at the bottom of this page', "Optional. Shown near the bottom of this design's page, above the quote form."),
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
        buttons: buttonList('Buttons at the bottom of this page', "Optional. Shown near the bottom of this design's page, above the quote form."),
      },
    }),
  },

  singletons: {
    homepage: singleton({
      label: 'Design: Project order and tile layout',
      path: 'src/content/homepage',
      previewUrl: '/all-projects',
      format: { data: 'yaml' },
      schema: {
        show: showPage('Services (or the home page, if that is hidden too)', 'Show the Design Work page', 'Each project keeps its own address and its own switch.'),
        featured: fields.array(fields.relationship({ label: 'Project', collection: 'projects' }), {
          label: 'First projects (drag to reorder)',
          description: 'These come first on the Design Work page. The first two also appear as the preview pictures when the Design box on the Home page is hovered (unless you pick pictures there).',
          itemLabel: (p) => p.value ?? 'Choose a project',
        }),
        more: fields.array(fields.relationship({ label: 'Project', collection: 'projects' }), {
          label: 'More projects, after those (drag to reorder)',
          description: 'Shown on the Design Work page after the first projects. Anything not listed anywhere appears last, A to Z.',
          itemLabel: (p) => p.value ?? 'Choose a project',
        }),
        workColumns: layoutFields('Design Work page tiles', '3').columns,
        workShape: layoutFields('Design Work page tiles', '3').shape,
      },
    }),

    splitPage: singleton({
      label: 'Home page',
      path: 'src/content/splitpage',
      previewUrl: '/',
      format: { data: 'yaml' },
      schema: {
        heading: fields.text({ label: 'Heading above the boxes', defaultValue: 'Warning!' }),
        subheading: fields.text({ label: 'Line under the heading', defaultValue: '[ the following content may be graphic ]' }),
        designHeading: fields.text({ label: 'Left box: heading', defaultValue: 'Design' }),
        designText: fields.text({ label: 'Left box: line under the heading', defaultValue: 'Web, Print, and More' }),
        designButton: fields.text({ label: 'Left box: button text', defaultValue: 'View work' }),
        designLink: fields.text({
          label: 'Left box: link',
          description: 'A page on this site such as /all-projects, or a full web address.',
          defaultValue: '/all-projects',
        }),
        designColor: colorField({ label: 'Left box: colour', description: 'Text turns light or dark automatically.', defaultValue: '#e8dfd0' }),
        designPreviewCount: fields.select({
          label: 'Left box: number of preview pictures',
          description: 'Shown when the box is hovered (computers only). 0 turns the previews off for this box.',
          options: [
            { label: '0', value: '0' as const },
            { label: '1', value: '1' as const },
            { label: '2', value: '2' as const },
            { label: '3', value: '3' as const },
            { label: '4', value: '4' as const },
          ],
          defaultValue: '2',
        }),
        designPreview1: cropImage({
          label: 'Left box: preview picture 1',
          description: 'Leave empty to use your first project.',
          directory: 'public/images/landing',
          publicPath: '/images/landing/',
          defaultShape: 'tile',
        }),
        designPreview2: cropImage({
          label: 'Left box: preview picture 2',
          description: 'Leave empty to use your second project.',
          directory: 'public/images/landing',
          publicPath: '/images/landing/',
          defaultShape: 'tile',
        }),
        designPreview3: cropImage({
          label: 'Left box: preview picture 3',
          description: 'Leave empty to use your third project.',
          directory: 'public/images/landing',
          publicPath: '/images/landing/',
          defaultShape: 'tile',
        }),
        designPreview4: cropImage({
          label: 'Left box: preview picture 4',
          description: 'Leave empty to use your fourth project.',
          directory: 'public/images/landing',
          publicPath: '/images/landing/',
          defaultShape: 'tile',
        }),
        artHeading: fields.text({ label: 'Right box: heading', defaultValue: 'Art' }),
        artText: fields.text({ label: 'Right box: line under the heading', defaultValue: 'Ketubahs & wedding design' }),
        artButton: fields.text({ label: 'Right box: button text', defaultValue: 'Explore' }),
        artLink: fields.text({
          label: 'Right box: link',
          description: 'A page on this site such as /art, or a full web address.',
          defaultValue: '/art/ketubahs',
        }),
        artColor: colorField({ label: 'Right box: colour', defaultValue: 'charcoal' }),
        artPreviewCount: fields.select({
          label: 'Right box: number of preview pictures',
          description: 'Shown when the box is hovered (computers only). 0 turns the previews off for this box.',
          options: [
            { label: '0', value: '0' as const },
            { label: '1', value: '1' as const },
            { label: '2', value: '2' as const },
            { label: '3', value: '3' as const },
            { label: '4', value: '4' as const },
          ],
          defaultValue: '2',
        }),
        artPreview1: cropImage({
          label: 'Right box: preview picture 1',
          description: 'Leave empty to use your first ketubah.',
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
        artPreview3: cropImage({
          label: 'Right box: preview picture 3',
          description: 'Leave empty to use your second ketubah.',
          directory: 'public/images/landing',
          publicPath: '/images/landing/',
          defaultShape: 'tile',
        }),
        artPreview4: cropImage({
          label: 'Right box: preview picture 4',
          description: 'Leave empty to use your second invitation.',
          directory: 'public/images/landing',
          publicPath: '/images/landing/',
          defaultShape: 'tile',
        }),
        previewShape: layoutFields('Preview pictures', '2').shape,
        previewSize: fields.select({
          label: 'Preview pictures: size',
          description: 'How big the preview pictures are. With 3 or 4 pictures they sit in two columns. Both boxes use the same size and shape.',
          options: [
            { label: 'Small', value: '110' as const },
            { label: 'Medium', value: '140' as const },
            { label: 'Large', value: '170' as const },
          ],
          defaultValue: '170',
        }),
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
      label: 'Ketubahs & Invitations pages',
      path: 'src/content/weddingspage',
      previewUrl: '/art/ketubahs',
      format: { data: 'yaml' },
      schema: {
        ketubahsShow: showPage('Invitations (or the home page, if that is hidden too)', 'Ketubahs page: show this page', 'Each ketubah keeps its own page, so links in order emails still work. To take one off sale, untick "Available to buy" on that ketubah.'),
        invitationsShow: showPage('the ketubahs', 'Invitations page: show this page', 'Each invitation keeps its own page and its own switch.'),
        ketubahsDark: fields.checkbox({ label: 'Ketubahs page: dark mode', description: 'Light text on a dark background. Untick for the light theme.', defaultValue: true }),
        invitationsDark: fields.checkbox({ label: 'Invitations page: dark mode', description: 'Light text on a dark background. Untick for the light theme.', defaultValue: true }),
        heading: fields.text({ label: 'Ketubahs page: heading', defaultValue: 'Weddings' }),
        subheading: fields.text({ label: 'Ketubahs page: subheading', defaultValue: 'Custom designed for your wedding day' }),
        intro: fields.text({ label: 'Ketubahs page: intro paragraph (optional)', multiline: true }),
        invitationsHeading: fields.text({
          label: 'Invitations page: heading',
        }),
        invitationsSubheading: fields.text({ label: 'Invitations page: subheading' }),
        invitationsIntro: fields.text({ label: 'Invitations page: intro paragraph (optional)', multiline: true }),
        background: colorField({
          label: 'Page background colour',
          description: 'Used when a page has dark mode on. Keep it dark, because the text is light then.',
          defaultValue: '#181a23',
        }),
        columns: layoutFields('Weddings tiles', '2').columns,
        shape: layoutFields('Weddings tiles', '2').shape,
        ketubahButtons: buttonList('Buttons under the Ketubahs list', 'Shown below the ketubahs on this page.'),
        invitationsButtons: buttonList('Buttons under the Invitations list', 'Shown below the invitations on this page.'),
        quoteHeading: fields.text({ label: 'Custom quote heading', defaultValue: 'Get a Custom Quote' }),
        quoteText: fields.text({ label: 'Custom quote text', multiline: true }),
      },
    }),

    textCategoryOrder: singleton({
      label: 'Art: Category order',
      path: 'src/content/text-category-order',
      format: { data: 'yaml' },
      schema: {
        order: orderListField({
          label: 'Order of the categories',
          description: 'The order of the filter buttons on the All ketubah texts page. Use the arrows to move a category up or down. A brand-new category appears here after the next site update.',
          options: textCategoryOptions,
        }),
      },
    }),

    invitationsPage: singleton({
      label: 'Invitations order',
      path: 'src/content/invitationspage',
      previewUrl: '/art/invitations',
      format: { data: 'yaml' },
      schema: {
        productDark: fields.checkbox({ label: "Dark mode on each invitation's own page", description: 'Light text on a dark background. Untick for the light theme.', defaultValue: false }),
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
      previewUrl: '/art/ketubahs',
      format: { contentField: 'disclaimer' },
      schema: {
        productDark: fields.checkbox({ label: "Dark mode on each ketubah's page and checkout", description: 'Light text on a dark background. Untick for the light theme.', defaultValue: false }),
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
        // The three text choices a buyer picks from on every ketubah page. The choices are fixed; the wording is yours.
        textHeading: fields.text({ label: 'Text choice: heading', defaultValue: 'Your ketubah text' }),
        textSelectTitle: fields.text({ label: 'Choice 1 (pick from your texts): title', defaultValue: 'Choose from our texts', validation: { isRequired: true } }),
        textSelectDescription: fields.text({ label: 'Choice 1: description', multiline: true }),
        textOwnTitle: fields.text({ label: 'Choice 2 (their own text): title', defaultValue: 'Submit my own text', validation: { isRequired: true } }),
        textOwnDescription: fields.text({ label: 'Choice 2: description', multiline: true }),
        textLaterTitle: fields.text({ label: 'Choice 3 (decide after ordering): title', defaultValue: 'Choose after purchase', validation: { isRequired: true } }),
        textLaterDescription: fields.text({ label: 'Choice 3: description', multiline: true }),
        textNeeded: fields.text({ label: 'Message if they continue without choosing', defaultValue: "Choose how you'd like to handle your text.", validation: { isRequired: true } }),
        accordions: fields.array(
          fields.object({
            title: fields.text({ label: 'Title', description: 'The line people click, e.g. Shipping and returns.' }),
            body: fields.markdoc.inline({ label: 'Text shown when opened' }),
          }),
          {
            label: 'Drop-down sections (shown on every ketubah)',
            description: 'Each one is a title that opens to show its text. They appear under the disclaimer. Drag to reorder.',
            itemLabel: (p) => p.fields.title.value || 'Section',
          },
        ),
        disclaimer: fields.markdoc({
          label: 'Disclaimer (shown on every ketubah)',
          description: 'Appears under the Buy now button on every ketubah page. Use the toolbar for bold, italics, links and lists. Leave empty to hide it.',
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
        show: showPage('the Design Work page'),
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
        show: showPage('the Design Work page'),
        heading: fields.text({ label: 'Headline', defaultValue: 'FAQ' }),
        intro: fields.text({ label: 'Line under the headline', multiline: true }),
        items: faqItems(),
      },
    }),

    weddingsAbout: singleton({
      label: 'Weddings: About the Art page',
      path: 'src/content/weddings-about',
      previewUrl: '/art/about',
      format: { contentField: 'body' },
      schema: {
        show: showPage('the ketubahs'),
        dark: fields.checkbox({ label: 'Dark mode', description: 'Light text on a dark background. Untick for the light theme.', defaultValue: true }),
        heading: fields.text({ label: 'Headline', defaultValue: 'About the Art' }),
        subheading: fields.text({ label: 'Line under the headline', multiline: true }),
        image: cropImage({
          label: 'Picture (optional)',
          directory: 'public/images/weddings',
          publicPath: '/images/weddings/',
        }),
        body: fields.markdoc({ label: 'Text', description: 'Use the toolbar for bold, italics, links, headings and lists.' }),
      },
    }),

    weddingsProcess: singleton({
      label: 'Art: Process page',
      path: 'src/content/weddings-process',
      previewUrl: '/art/process',
      format: { data: 'yaml' },
      schema: {
        show: showPage('the ketubahs'),
        dark: fields.checkbox({ label: 'Dark mode', description: 'Light text on a dark background. Untick for the light theme.', defaultValue: true }),
        heading: fields.text({ label: 'Headline', defaultValue: 'Process' }),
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

    ketubahQuestionnaire: singleton({
      label: 'Art: Ketubah questionnaire',
      path: 'src/content/ketubah-questionnaire',
      previewUrl: '/art/ketubah-text-selection',
      format: { data: 'yaml' },
      schema: {
        show: showPage('the ketubahs', 'Show this page', 'Choosing a text at checkout keeps working either way.'),
        dark: fields.checkbox({ label: 'Dark mode', description: 'Light text on a dark background. Untick for the light theme.', defaultValue: false }),
        heading: fields.text({ label: 'Headline', defaultValue: 'Your Ketubah Text' }),
        intro: fields.text({ label: 'Line under the headline', multiline: true }),
        learnTitle: fields.text({ label: 'Learn more button: title', description: 'The third button on the first screen. It opens the art FAQ. Leave empty to remove it.', defaultValue: 'Learn more' }),
        learnText: fields.text({ label: 'Learn more button: text under the title', multiline: true }),
        thankYou: fields.text({ label: 'Message after they send it', multiline: true }),
        texts: fields.array(
          fields.object({
            name: fields.text({ label: 'Name of the text' }),
            description: fields.text({ label: 'One-line description', description: 'Shown on the card.' }),
            fullText: fields.text({ label: 'Full text, English', description: 'The complete English wording. Opens in a pop-up when someone clicks Read text. Blank lines start a new paragraph.', multiline: true }),
            hebrewText: fields.text({ label: 'Full text, Hebrew (or Aramaic)', description: 'The Hebrew or Aramaic wording. Use the same number of paragraphs as the English so the two line up side by side in the pop-up.', multiline: true }),
            category: radioField({ label: 'Category', description: 'Pick one. Add or rename categories in Art: Text categories (a brand-new category shows up here after the next site update).', options: textCategoryOptions }),
            tags: fields.multiselect({
              label: 'Tags',
              description: 'Tick every tag that fits, untick to remove. Create and rename tags in Art: Text tags (a brand-new tag shows up here after the next site update).',
              options: textTagOptions,
            }),
            languages: fields.multiselect({
              label: 'Languages available',
              options: [
                { label: 'Aramaic only', value: 'aramaic' },
                { label: 'Aramaic and English', value: 'aramaic-en' },
                { label: 'Hebrew and English', value: 'he-en' },
                { label: 'Hebrew only', value: 'he' },
                { label: 'English only', value: 'en' },
              ],
            }),
          }),
          {
            label: 'Texts to choose from (drag to reorder)',
            description: 'The questionnaire matches people to these texts using the category and languages.',
            itemLabel: (p) => p.fields.name.value || 'Text',
          },
        ),
      },
    }),

    weddingsFaq: singleton({
      label: 'Weddings: FAQ page',
      path: 'src/content/weddings-faq',
      previewUrl: '/art/faq',
      format: { data: 'yaml' },
      schema: {
        show: showPage('the ketubahs'),
        dark: fields.checkbox({ label: 'Dark mode', description: 'Light text on a dark background. Untick for the light theme.', defaultValue: true }),
        heading: fields.text({ label: 'Headline', defaultValue: 'FAQ' }),
        intro: fields.text({ label: 'Line under the headline', multiline: true }),
        items: faqItems(),
      },
    }),

    about: singleton({
      label: 'About page',
      path: 'src/content/about',
      previewUrl: '/about',
      format: { contentField: 'body' },
      schema: {
        show: showPage('the home page'),
        title: fields.text({ label: 'Headline', description: 'The big title at the top of the page.', defaultValue: 'About' }),
        heading: fields.text({ label: 'Line under the headline', multiline: true }),
        body: fields.markdoc({
          label: 'Intro text',
          description: 'Use the toolbar for bold, italics, links, headings and lists.',
        }),
        testimonial: fields.object(
          {
            quote: fields.text({ label: 'Quote', multiline: true }),
            name: fields.text({ label: 'Name' }),
            role: fields.text({ label: 'Role', description: 'e.g. branding client' }),
          },
          { label: 'Testimonial' },
        ),
        buttons: fields.array(
          fields.object({
            label: fields.text({ label: 'Button text', validation: { isRequired: true } }),
            link: fields.text({
              label: 'Link',
              description: 'A page on this site like /design/services or /art, or a full address like https://example.com.',
              validation: { isRequired: true },
            }),
          }),
          {
            label: 'Buttons at the bottom',
            description: 'Add, remove, reorder or edit the buttons shown under the testimonial.',
            itemLabel: (props) => props.fields.label.value || 'Button',
          },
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
