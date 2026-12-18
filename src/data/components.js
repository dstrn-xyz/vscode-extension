/*
 * copyright 2019-2026 dstrn
 * licensed under the apache license, version 2.0
 * https://www.apache.org/licenses/LICENSE-2.0
 */

const COMPONENTS = [
  {
    tag: 'd-form',
    description: 'ajax form with automatic csrf token and spa response swapping',
    snippet: '<d-form action="${1:/}" method="${2|POST,GET,PUT,DELETE|}">\n\t$0\n</d-form>',
    props: [
      { name: 'action', type: 'string', description: 'submission endpoint url' },
      { name: 'method', type: 'string', description: 'http method post get put delete', values: ['POST', 'GET', 'PUT', 'DELETE'] },
      { name: 'rules', type: 'string', description: 'client side validation rules json' },
      { name: 'target', type: 'string', description: 'selector to replace with response' },
      { name: 'navigate', type: 'boolean', description: 'run full dspa lifecycle on response' },
      { name: 'force-reload', type: 'string', description: 'reload mode all success error or false' },
      { name: 'callback', type: 'string', description: 'global callback function name' },
      { name: 'haptic', type: 'string', description: 'disables tactile vibration when set to false', values: ['false'] }
    ]
  },
  {
    tag: 'd-link',
    description: 'client side spa link with target and swap control',
    snippet: '<d-link href="${1:/}">$0</d-link>',
    props: [
      { name: 'href', type: 'string', description: 'destination route or url' },
      { name: 'target', type: 'string', description: 'css selector for swap container' },
      { name: 'src', type: 'string', description: 'css selector of source element in response' },
      { name: 'mode', type: 'string', description: 'swap mode inner outer append prepend', values: ['inner', 'outer', 'append', 'prepend'] },
      { name: 'preserve-scroll', type: 'boolean', description: 'maintain scroll position across navigation' },
      { name: 'd-full-reload', type: 'boolean', description: 'bypass spa and force full page reload' },
      { name: 'd-nav-url', type: 'string', description: 'url path to match for active state' },
      { name: 'd-nav-active', type: 'string', description: 'class name applied when route matches' },
      { name: 'd-nav-exact', type: 'boolean', description: 'require exact url match for active class' }
    ]
  },
  {
    tag: 'd-breadcrumb',
    description: 'hierarchical navigation trail with custom separators and collapsible items',
    snippet: '<d-breadcrumb>\n\t<a d-link href="${1:/}">${2:home}</a>\n\t<span>${3:current}</span>\n</d-breadcrumb>',
    props: [
      { name: 'separator', type: 'string', description: 'custom text or dstrn icon class separator' },
      { name: 'max-items', type: 'number', description: 'maximum visible items before collapsing middle entries' },
      { name: 'items', type: 'array', description: 'array or json array of breadcrumb item objects' }
    ]
  },
  {
    tag: 'd-button',
    description: 'native button semantics with automatic haptic feedback',
    snippet: '<d-button class="${1:btn}">$0</d-button>',
    props: [
      { name: 'type', type: 'string', description: 'button type ("button", "submit")', values: ['button', 'submit'] },
      { name: 'disabled', type: 'boolean', description: 'whether the button is disabled' },
      { name: 'haptic', type: 'string', description: 'disables tactile vibration when set to false', values: ['false'] }
    ]
  },
  {
    tag: 'd-buttongroup',
    description: 'horizontal or vertical container fusing related buttons, addons, and popover triggers',
    snippet: '<d-buttongroup>\n\t<button class="btn btn-outline">${1:first}</button>\n\t<button class="btn btn-outline">${2:second}</button>\n</d-buttongroup>',
    props: [
      { name: 'orientation', type: 'string', description: 'layout axis ("horizontal" or "vertical")', values: ['horizontal', 'vertical'] },
      { name: 'disabled', type: 'boolean', description: 'disables interactive controls and form components inside the button group (skipping non-editable d-key)' },
      { name: 'dividers', type: 'boolean', description: 'adds automatic hairline dividers between solid buttons' }
    ]
  },
  {
    tag: 'd-calendar',
    description: 'interactive calendar with single, range, and multiple date selection and localized date formatting',
    snippet: '<d-calendar mode="${1|single,range,multiple|}" value="${2:2026-11-19}"></d-calendar>',
    props: [
      { name: 'mode', type: 'string', description: 'selection mode ("single", "range", "multiple")', values: ['single', 'range', 'multiple'] },
      { name: 'value', type: 'string', description: 'selected ISO date (YYYY-MM-DD), range (from,to), or comma-separated list' },
      { name: 'month', type: 'number', description: 'active month index (1 to 12)' },
      { name: 'year', type: 'number', description: 'active year (e.g. 2026)' },
      { name: 'min', type: 'string', description: 'minimum selectable date in YYYY-MM-DD format' },
      { name: 'max', type: 'string', description: 'maximum selectable date in YYYY-MM-DD format' },
      { name: 'locale', type: 'string', description: 'BCP 47 locale code (defaults to document language)' },
      { name: 'era', type: 'string', description: 'calendar era system ("japanese" for Wareki display)', values: ['japanese'] },
      { name: 'week-starts-on', type: 'number', description: 'first day of week (0 Sunday, 1 Monday)', values: ['0', '1'] },
      { name: 'show-outside-days', type: 'boolean', description: 'whether to show adjacent month padding days' },
      { name: 'disabled', type: 'boolean', description: 'disables calendar interaction' },
      { name: 'haptic', type: 'string', description: 'disables tactile vibration when set to false', values: ['false'] }
    ]
  },
  {
    tag: 'd-codeblock',
    description: 'syntax-highlighted code block with title bar, copy button, line numbers, line highlighting, and diff mode',
    snippet: '<d-codeblock title="${1:script.js}" lang="${2:javascript}" copyable>\n\t$0\n</d-codeblock>',
    props: [
      { name: 'lang', type: 'string', description: 'programming language for syntax highlighting (e.g. javascript, php, css)' },
      { name: 'title', type: 'string', description: 'filename or caption displayed in the header bar' },
      { name: 'code', type: 'string', description: 'raw source code string passed via attribute or property' },
      { name: 'line-numbers', type: 'boolean', description: 'displays gutter with sequential line numbers' },
      { name: 'highlight', type: 'string', description: 'comma-separated line numbers or ranges to highlight (e.g. "2,4-6")' },
      { name: 'copyable', type: 'boolean', description: 'displays copy to clipboard button in header' },
      { name: 'diff', type: 'boolean', description: 'enables diff mode with green added and red removed lines' },
      { name: 'wrap', type: 'boolean', description: 'wraps long lines instead of scrolling horizontally' },
      { name: 'max-height', type: 'string', description: 'maximum scrollable height for long code snippets' },
      { name: 'code-font-size', type: 'string', description: 'custom font size applied specifically to code text' }
    ]
  },
  {
    tag: 'd-datepicker',
    description: 'form-associated date picker combining popover overlay and calendar selection',
    snippet: '<d-datepicker name="${1:date}" placeholder="${2:pick a date}" clearable></d-datepicker>',
    props: [
      { name: 'name', type: 'string', description: 'form field name for FormData submissions' },
      { name: 'value', type: 'string', description: 'selected date in YYYY-MM-DD, range from,to, or comma-separated list' },
      { name: 'mode', type: 'string', description: 'selection mode ("single", "multiple", or "range")', values: ['single', 'multiple', 'range'] },
      { name: 'placeholder', type: 'string', description: 'custom trigger placeholder when empty' },
      { name: 'format', type: 'string', description: 'display formatting ("localized" or empty for ISO)', values: ['localized'] },
      { name: 'era', type: 'string', description: 'calendar era system ("japanese" for Wareki display)', values: ['japanese'] },
      { name: 'min', type: 'string', description: 'minimum selectable date in YYYY-MM-DD format' },
      { name: 'max', type: 'string', description: 'maximum selectable date in YYYY-MM-DD format' },
      { name: 'locale', type: 'string', description: 'BCP 47 locale code for calendar and date formatting' },
      { name: 'clearable', type: 'boolean', description: 'displays clear button when date is selected' },
      { name: 'disabled', type: 'boolean', description: 'disables datepicker interaction and omits form value' },
      { name: 'week-starts-on', type: 'number', description: 'first day of week (0 Sunday, 1 Monday)', values: ['0', '1'] },
      { name: 'show-outside-days', type: 'boolean', description: 'whether to show adjacent month padding days' },
      { name: 'close-on-select', type: 'boolean', description: 'auto closes popover after date selection' },
      { name: 'side', type: 'string', description: 'preferred popover side ("bottom" or "top")', values: ['bottom', 'top'] },
      { name: 'align', type: 'string', description: 'preferred popover alignment ("start", "center", "end")', values: ['start', 'center', 'end'] },
      { name: 'error', type: 'string', description: 'validation error message' },
      { name: 'haptic', type: 'string', description: 'disables tactile vibration when set to false', values: ['false'] }
    ]
  },
  {
    tag: 'd-checkbox',
    description: 'form associated checkbox switch component',
    snippet: '<d-checkbox text="${1:label}" name="${2:name}" value="${3:1}"></d-checkbox>',
    props: [
      { name: 'checked', type: 'boolean', description: 'whether the checkbox is checked' },
      { name: 'text', type: 'string', description: 'label text displayed beside toggle' },
      { name: 'name', type: 'string', description: 'form field name' },
      { name: 'value', type: 'string', description: 'form submission payload value' },
      { name: 'placement', type: 'string', description: 'toggle position relative to label ("after" or "before")', values: ['after', 'before'] },
      { name: 'disabled', type: 'boolean', description: 'disables the checkbox and omits its form value' },
      { name: 'error', type: 'string', description: 'validation error message' },
      { name: 'haptic', type: 'string', description: 'disables tactile vibration when set to false', values: ['false'] }
    ]
  },
  {
    tag: 'd-color-picker',
    description: 'interactive hex color picker with 2d plane and hue slider',
    snippet: '<d-color-picker name="${1:color}" value="${2:#d3ac5f}"></d-color-picker>',
    props: [
      { name: 'value', type: 'string', description: 'current hex color string' },
      { name: 'name', type: 'string', description: 'form field name' },
      { name: 'id', type: 'string', description: 'element identifier' },
      { name: 'label', type: 'string', description: 'header label displayed above picker' },
      { name: 'disabled', type: 'boolean', description: 'disables color picker interaction and omits form value' },
      { name: 'error', type: 'string', description: 'validation error message' },
      { name: 'haptic', type: 'string', description: 'disables tactile vibration when set to false', values: ['false'] },
      { name: 'opened', type: 'boolean', description: 'whether popup is open' }
    ]
  },
  {
    tag: 'd-combobox',
    description: 'searchable dropdown select with floating placement',
    snippet: '<d-combobox name="${1:name}" placeholder="${2:select}">\n\t<option value="${3:value}">${4:label}</option>\n</d-combobox>',
    props: [
      { name: 'placeholder', type: 'string', description: 'placeholder text when empty' },
      { name: 'value', type: 'string', description: 'selected option value' },
      { name: 'name', type: 'string', description: 'form field name' },
      { name: 'allow-search', type: 'boolean', description: 'enable search input filter' },
      { name: 'allow-input', type: 'boolean', description: 'allow custom text input' },
      { name: 'horizontal', type: 'boolean', description: 'render options horizontally' },
      { name: 'empty-text', type: 'string', description: 'custom empty state message when no options match' },
      { name: 'options', type: 'array', description: 'array of strings or option objects ({value, text, content, nodes, html})' },
      { name: 'disabled', type: 'boolean', description: 'disables selection and omits form value' },
      { name: 'error', type: 'string', description: 'validation error message' },
      { name: 'haptic', type: 'string', description: 'disables tactile vibration when set to false', values: ['false'] },
      { name: 'id', type: 'string', description: 'element identifier' }
    ]
  },
  {
    tag: 'd-context-menu',
    description: 'right click contextual menu clamped to viewport',
    snippet: '<d-context-menu>\n\t$0\n</d-context-menu>',
    props: [
      { name: 'opened', type: 'boolean', description: 'whether the context menu is open' },
      { name: 'parent', type: 'string', description: 'selector for target parent element' },
      { name: 'haptic', type: 'string', description: 'disables tactile vibration when set to false', values: ['false'] }
    ]
  },
  {
    tag: 'd-drawer',
    description: 'offcanvas sliding drawer panel',
    snippet: '<d-drawer direction="${1|left,right,top,bottom|}">\n\t$0\n</d-drawer>',
    props: [
      { name: 'direction', type: 'string', description: 'entrance edge left right top bottom', values: ['left', 'right', 'top', 'bottom'] },
      { name: 'opened', type: 'boolean', description: 'visibility state of drawer' }
    ]
  },
  {
    tag: 'd-dropdown',
    description: 'collapsible accordion dropdown container',
    snippet: '<d-dropdown header="${1:dropdown}">\n\t$0\n</d-dropdown>',
    props: [
      { name: 'header', type: 'string', description: 'title text displayed on clickable header bar' },
      { name: 'opened', type: 'boolean', description: 'whether the dropdown is expanded' },
      { name: 'haptic', type: 'string', description: 'disables tactile vibration when set to false', values: ['false'] }
    ]
  },
  {
    tag: 'd-file-input',
    description: 'file dropzone with interactive item list and compact bar mode',
    snippet: '<d-file-input name="${1:file}" accept="${2:*/*}"></d-file-input>',
    props: [
      { name: 'accept', type: 'string', description: 'allowed mime types or extensions' },
      { name: 'icon', type: 'string', description: 'icon class displayed in dropzone' },
      { name: 'name', type: 'string', description: 'form field name' },
      { name: 'id', type: 'string', description: 'component identifier' },
      { name: 'placeholder', type: 'string', description: 'primary dropzone title' },
      { name: 'subtitle', type: 'string', description: 'secondary helper subtitle' },
      { name: 'compact', type: 'boolean', description: 'renders as a slim horizontal bar when true' },
      { name: 'multiple', type: 'boolean', description: 'allow multiple file selection' },
      { name: 'disabled', type: 'boolean', description: 'disables dropzone interaction and omits form value' },
      { name: 'error', type: 'string', description: 'validation error message' },
      { name: 'haptic', type: 'string', description: 'disables tactile vibration when set to false', values: ['false'] },
      { name: 'value', type: 'object', description: 'File, File[], or url string payload' }
    ]
  },
  {
    tag: 'd-hamburger',
    description: 'responsive navigation button with automated overlay',
    snippet: '<d-hamburger target="${1:#nav-links}" breakpoint="${2|md,sm,lg,xl,xxl,ultra|}"></d-hamburger>',
    props: [
      { name: 'opened', type: 'boolean', description: 'whether the overlay is open' },
      { name: 'breakpoint', type: 'string', description: 'screen width breakpoint sm md lg xl xxl ultra', values: ['sm', 'md', 'lg', 'xl', 'xxl', 'ultra'] },
      { name: 'target', type: 'string', description: 'selector of navigation links container' },
      { name: 'animation', type: 'string', description: 'overlay transition animation', values: ['slide-down', 'fade', 'slide-right', 'slide-left'] },
      { name: 'direction', type: 'string', description: 'overlay entrance direction', values: ['top', 'right', 'left', 'bottom'] },
      { name: 'size', type: 'string', description: 'hamburger button size in em units' },
      { name: 'color', type: 'string', description: 'button stroke color' },
      { name: 'activecolor', type: 'string', description: 'button color when open' },
      { name: 'autohidetarget', type: 'boolean', description: 'automatically hide desktop target container below breakpoint' },
      { name: 'title', type: 'string', description: 'fallback header title when header slot is omitted' }
    ]
  },
  {
    tag: 'd-hold-button',
    description: 'press and hold button that prevents accidental triggers',
    snippet: '<d-hold-button delay="${1:800}">\n\t$0\n</d-hold-button>',
    props: [
      { name: 'delay', type: 'number', description: 'hold duration in milliseconds required before triggering action' },
      { name: 'type', type: 'string', description: 'button type ("button", "submit")', values: ['button', 'submit'] },
      { name: 'disabled', type: 'boolean', description: 'whether the button is disabled' },
      { name: 'haptic', type: 'string', description: 'disables tactile vibration when set to false', values: ['false'] }
    ]
  },
  {
    tag: 'd-icon-button',
    description: 'icon action button with surface styling',
    snippet: '<d-icon-button icon="${1:dstrn-heart-line}" size="${2:2em}"></d-icon-button>',
    props: [
      { name: 'icon', type: 'string', description: 'css icon class name' },
      { name: 'size', type: 'string', description: 'font size of the icon container' },
      { name: 'color', type: 'string', description: 'default icon color' },
      { name: 'activecolor', type: 'string', description: 'active icon color' },
      { name: 'id', type: 'string', description: 'component identifier' },
      { name: 'disabled', type: 'boolean', description: 'disables button interaction' },
      { name: 'haptic', type: 'string', description: 'disables tactile vibration when set to false', values: ['false'] }
    ]
  },
  {
    tag: 'd-image-input',
    description: 'drag and drop image dropzone with instant client preview and action overlay',
    snippet: '<d-image-input name="${1:image}" fit="${2|contain,cover,fill|}"></d-image-input>',
    props: [
      { name: 'accept', type: 'string', description: 'allowed image mime types' },
      { name: 'icon', type: 'string', description: 'placeholder icon class' },
      { name: 'name', type: 'string', description: 'form field name' },
      { name: 'id', type: 'string', description: 'component identifier' },
      { name: 'placeholder', type: 'string', description: 'dropzone title text' },
      { name: 'subtitle', type: 'string', description: 'dropzone subtitle text' },
      { name: 'replace-text', type: 'string', description: 'text for overlay replace button' },
      { name: 'delete-text', type: 'string', description: 'text for overlay delete button' },
      { name: 'no-replace', type: 'boolean', description: 'hides the replace button when true' },
      { name: 'no-delete', type: 'boolean', description: 'hides the delete button when true' },
      { name: 'fit', type: 'string', description: 'object-fit css property', values: ['contain', 'cover', 'fill'] },
      { name: 'aspect-ratio', type: 'string', description: 'css aspect-ratio property for the dropzone' },
      { name: 'disabled', type: 'boolean', description: 'disables dropzone interaction and omits form value' },
      { name: 'error', type: 'string', description: 'validation error message' },
      { name: 'haptic', type: 'string', description: 'disables tactile vibration when set to false', values: ['false'] },
      { name: 'value', type: 'object', description: 'File object or image url string' }
    ]
  },
  {
    tag: 'd-key',
    description: 'tactile keyboard keycap badge and optional shortcut recorder input',
    snippet: '<d-key>${1:cmd+k}</d-key>',
    props: [
      { name: 'value', type: 'string', description: 'normalized shortcut chord string' },
      { name: 'name', type: 'string', description: 'form field name' },
      { name: 'separator', type: 'string', description: 'separator rendered between keycaps' },
      { name: 'editable', type: 'boolean', description: 'enables click to record shortcut input mode' },
      { name: 'live', type: 'boolean', description: 'highlights keycaps when physical keys are pressed' },
      { name: 'placeholder', type: 'string', description: 'placeholder text when empty in editable mode' },
      { name: 'disabled', type: 'boolean', description: 'disables editing and omits form value (non editable instances are skipped by form and button group disabling)' },
      { name: 'error', type: 'string', description: 'validation error message' },
      { name: 'haptic', type: 'string', description: 'disables tactile vibration when set to false', values: ['false'] },
      { name: 'clearable', type: 'boolean', description: 'allows clearing shortcut with backspace or delete' }
    ]
  },
  {
    tag: 'd-loader',
    description: 'canvas arc spinner with automatic viewport intersection pause',
    snippet: '<d-loader style="width: 2em; height: 2em;"></d-loader>',
    props: [
      { name: 'color', type: 'string', description: 'stroke color (defaults to --accent or computed text color)' }
    ]
  },
  {
    tag: 'd-menubar',
    description: 'desktop application menubar with submenus, checkable items, radio groups, and keyboard navigation',
    snippet: '<d-menubar>\n\t<div d-menu="${1:file}">\n\t\t<span slot="trigger">${2:file}</span>\n\t\t<div slot="content">\n\t\t\t<div d-item value="${3:new}" shortcut="${4:cmd+n}">${5:new}</div>\n\t\t</div>\n\t</div>\n</d-menubar>',
    props: [
      { name: 'items', type: 'array', description: 'structured menu definition array' },
      { name: 'disabled', type: 'boolean', description: 'disable menubar interactions' },
      { name: 'haptic', type: 'string', description: 'disables tactile vibration for descendant controls when set to false', values: ['false'] }
    ]
  },
  {
    tag: 'd-modal',
    description: 'modal dialog container with page scroll locking and backdrop dismiss protection',
    snippet: '<d-modal id="${1:modal-id}" persistent>\n\t$0\n</d-modal>',
    props: [
      { name: 'opened', type: 'boolean', description: 'whether the modal is currently visible' },
      { name: 'persistent', type: 'boolean', description: 'whether the element remains in the dom when closed via backdrop click' }
    ]
  },
  {
    tag: 'd-morph',
    description: 'physics based morphing animation engine (dMotion) that transitions between named elements',
    snippet: '<d-morph name="${1:card}" d-action="${2|click,long-press,click-out|}" d-to="${3:detail}">$0</d-morph>',
    props: [
      { name: 'name', type: 'string', description: 'unique morph identifier registered in window.dMotion' },
      { name: 'd-visible', type: 'boolean', description: 'marks this morph element as initially active and visible' },
      { name: 'd-action', type: 'string', description: 'trigger action', values: ['click', 'long-press', 'click-out'] },
      { name: 'd-to', type: 'string', description: 'target morph name to transition to' },
      { name: 'd-duration', type: 'number', description: 'transition duration in milliseconds' }
    ]
  },
  {
    tag: 'd-navmenu',
    description: 'horizontal website navigation menu with shared morphing viewport and mobile hamburger pairing',
    snippet: '<d-navmenu id="${1:site-nav}">\n\t<a d-link href="${2:/}">${3:overview}</a>\n\t<div d-submenu="${4:products}">\n\t\t<span slot="trigger">${4:products}</span>\n\t\t<div slot="content">\n\t\t\t<a d-link href="${5:/features}" class="d-navmenu-sublink">\n\t\t\t\t<span class="d-navmenu-sublink-title">${6:features}</span>\n\t\t\t</a>\n\t\t</div>\n\t</div>\n</d-navmenu>',
    props: [
      { name: 'items', type: 'array', description: 'structured items array' },
      { name: 'delay', type: 'number', description: 'hover grace delay in milliseconds' },
      { name: 'orientation', type: 'string', description: 'menu orientation', values: ['horizontal', 'vertical'] },
      { name: 'align', type: 'string', description: 'viewport alignment relative to active trigger', values: ['center', 'start', 'end'] },
      { name: 'disabled', type: 'boolean', description: 'disable navigation interactions' },
      { name: 'haptic', type: 'string', description: 'disables tactile vibration for descendant controls when set to false', values: ['false'] }
    ]
  },
  {
    tag: 'd-notification',
    description: 'toast notification card with linear progress bar countdown',
    snippet: '<d-notification timer="${1:4000}" opened>\n\t$0\n</d-notification>',
    props: [
      { name: 'opened', type: 'boolean', description: 'whether the toast notification is displayed' },
      { name: 'timer', type: 'number', description: 'auto dismissal duration in milliseconds (0 disables timer)' }
    ]
  },
  {
    tag: 'd-otp',
    description: 'form associated one time password input with segmented slots and paste sanitization',
    snippet: '<d-otp length="${1:6}" separator="${2:3}" name="${3:code}"></d-otp>',
    props: [
      { name: 'length', type: 'number', description: 'number of character slots' },
      { name: 'value', type: 'string', description: 'sanitized otp string value' },
      { name: 'name', type: 'string', description: 'form field name' },
      { name: 'pattern', type: 'string', description: 'character filter preset or regex', values: ['digits', 'alphanumeric', 'alpha'] },
      { name: 'separator', type: 'string', description: 'group interval or comma split indices' },
      { name: 'mask', type: 'boolean', description: 'masks entered characters as dots' },
      { name: 'disabled', type: 'boolean', description: 'disables editing and omits form value' },
      { name: 'invalid', type: 'boolean', description: 'shows invalid error border styling' },
      { name: 'autofocus', type: 'boolean', description: 'focuses otp input on mount' },
      { name: 'uppercase', type: 'boolean', description: 'uppercases entered letters' },
      { name: 'error', type: 'string', description: 'validation error message' },
      { name: 'haptic', type: 'string', description: 'disables tactile vibration when set to false', values: ['false'] }
    ]
  },
  {
    tag: 'd-popover',
    description: 'top layer floating popover container with click or hover triggers and scroll tracking',
    snippet: '<d-popover side="${1|bottom,top,left,right|}" align="${2|start,center,end|}">\n\t<button slot="trigger" class="btn btn-outline">${3:open}</button>\n\t<div slot="content">$0</div>\n</d-popover>',
    props: [
      { name: 'opened', type: 'boolean', description: 'whether the popover is open' },
      { name: 'trigger', type: 'string', description: 'activation mode', values: ['click', 'hover', 'manual'] },
      { name: 'side', type: 'string', description: 'preferred placement side', values: ['bottom', 'top', 'left', 'right', 'inline-start', 'inline-end'] },
      { name: 'align', type: 'string', description: 'alignment along anchor axis', values: ['start', 'center', 'end'] },
      { name: 'offset', type: 'number', description: 'pixel gap between anchor and popover' },
      { name: 'match-width', type: 'boolean', description: 'matches popover width to anchor width' },
      { name: 'hover-delay', type: 'number', description: 'hover open and close delay in milliseconds' },
      { name: 'target', type: 'string', description: 'css selector for an external anchor element' },
      { name: 'close-on-click-outside', type: 'boolean', description: 'closes when clicking outside the popover' },
      { name: 'close-on-escape', type: 'boolean', description: 'closes when pressing escape' },
      { name: 'exclusive', type: 'boolean', description: 'closes unrelated open popovers when opening' },
      { name: 'unstyled', type: 'boolean', description: 'removes default card chrome for custom overlays' }
    ]
  },
  {
    tag: 'd-progress',
    description: 'gpu composited progress bar indicator with label and indeterminate mode',
    snippet: '<d-progress value="${1:50}" label="${2:progress}" show-value></d-progress>',
    props: [
      { name: 'value', type: 'number', description: 'current progress value' },
      { name: 'min', type: 'number', description: 'minimum bound value' },
      { name: 'max', type: 'number', description: 'maximum bound value' },
      { name: 'indeterminate', type: 'boolean', description: 'enables continuous indeterminate animation' },
      { name: 'label', type: 'string', description: 'header label displayed above track' },
      { name: 'show-value', type: 'boolean', description: 'displays percentage readout above track' },
      { name: 'color', type: 'string', description: 'custom indicator color value' },
      { name: 'size', type: 'string', description: 'custom track height value' }
    ]
  },
  {
    tag: 'd-radiobutton',
    description: 'form associated radio button with group coordination and keyboard navigation',
    snippet: '<d-radiobutton name="${1:group}" value="${2:option}" text="${3:label}"></d-radiobutton>',
    props: [
      { name: 'checked', type: 'boolean', description: 'whether this radio option is selected' },
      { name: 'name', type: 'string', description: 'radio group and form field name' },
      { name: 'value', type: 'string', description: 'form payload value when selected' },
      { name: 'text', type: 'string', description: 'primary label text' },
      { name: 'description', type: 'string', description: 'optional secondary description text' },
      { name: 'placement', type: 'string', description: 'indicator position ("before" or "after")', values: ['before', 'after'] },
      { name: 'disabled', type: 'boolean', description: 'disables selection and omits form value' },
      { name: 'error', type: 'string', description: 'validation error message' },
      { name: 'haptic', type: 'string', description: 'disables tactile vibration when set to false', values: ['false'] }
    ]
  },
  {
    tag: 'd-questionnaire',
    description: 'interactive multi step questionnaire with progress tracking and keyboard shortcuts',
    snippet: '<d-questionnaire name="${1:survey}">\n  <div d-step name="${2:role}" title="${3:select your role}" type="single">\n    <div d-option value="${4:dev}" text="${5:developer}"></div>\n  </div>\n</d-questionnaire>',
    props: [
      { name: 'name', type: 'string', description: 'form field name for serialized answers' },
      { name: 'value', type: 'string', description: 'json string of answers' },
      { name: 'current-step', type: 'number', description: 'active step index' },
      { name: 'auto-advance', type: 'boolean', description: 'automatically advance on single choice selection' },
      { name: 'show-progress', type: 'boolean', description: 'display step progress bar' },
      { name: 'show-shortcuts', type: 'boolean', description: 'display numeric shortcut badges' },
      { name: 'disabled', type: 'boolean', description: 'disables navigation and inputs and omits form value' },
      { name: 'error', type: 'string', description: 'validation error message' },
      { name: 'haptic', type: 'string', description: 'disables tactile vibration when set to false', values: ['false'] },
      { name: 'questions', type: 'string', description: 'json array of question definitions' }
    ]
  },
  {
    tag: 'd-sheet',
    description: 'bottom sheet overlay with draggable handle, scrollable body, and static helpers',
    snippet: '<d-sheet id="${1:sheet-id}" persistent>\n\t$0\n</d-sheet>',
    props: [
      { name: 'opened', type: 'boolean', description: 'whether the sheet is currently visible' },
      { name: 'persistent', type: 'boolean', description: 'whether the element remains in the dom when closed via backdrop click or handle drag' }
    ]
  },
  {
    tag: 'd-sidebar',
    description: 'application shell sidebar with offcanvas sliding and icon collapse mode',
    snippet: '<d-sidebar id="${1:app-sidebar}" collapsible="${2|offcanvas,icon,none|}" variant="${3|sidebar,floating,inset|}">\n  <div slot="header">\n    <span class="d-sidebar-label">${4:workspace}</span>\n  </div>\n  <div d-sidebar-group>\n    <div d-sidebar-menu>\n      <a d-sidebar-item href="${5:/dashboard}" active>\n        <span class="d-sidebar-label">${6:dashboard}</span>\n      </a>\n    </div>\n  </div>\n  <div d-sidebar-rail></div>\n</d-sidebar>',
    props: [
      { name: 'side', type: 'string', description: 'sidebar position ("left" or "right")', values: ['left', 'right'] },
      { name: 'collapsible', type: 'string', description: 'collapsible mode ("offcanvas", "icon", "none")', values: ['offcanvas', 'icon', 'none'] },
      { name: 'variant', type: 'string', description: 'appearance variant ("sidebar", "floating", "inset")', values: ['sidebar', 'floating', 'inset'] },
      { name: 'opened', type: 'boolean', description: 'expanded or open state' },
      { name: 'breakpoint', type: 'string', description: 'mobile drawer threshold ("sm", "md", "lg", "xl", or query)' },
      { name: 'shortcut', type: 'string', description: 'keyboard shortcut to toggle sidebar' },
      { name: 'persist', type: 'string', description: 'localstorage key to remember open state' },
      { name: 'contained', type: 'boolean', description: 'contain sidebar within parent element instead of viewport' },
      { name: 'toggle-button', type: 'boolean', description: 'persistent edge toggle button on sidebar border' }
    ]
  },
  {
    tag: 'd-skeleton',
    description: 'placeholder content loading shimmer box',
    snippet: '<d-skeleton type="${1|text,circle,rect,card|}" lines="${2:3}" width="${3:100%}"></d-skeleton>',
    props: [
      { name: 'type', type: 'string', description: 'preset shape', values: ['text', 'circle', 'rect', 'card'] },
      { name: 'lines', type: 'number', description: 'line count for text type' },
      { name: 'width', type: 'string', description: 'element width in css units' },
      { name: 'height', type: 'string', description: 'element height in css units' },
      { name: 'size', type: 'string', description: 'shorthand for equal width and height on circle and rect' },
      { name: 'gap', type: 'string', description: 'vertical gap between lines in text mode' },
      { name: 'radius', type: 'string', description: 'custom border radius override' }
    ]
  },
  {
    tag: 'd-slider',
    description: 'range slider with numeric readout and fill track',
    snippet: '<d-slider name="${1:volume}" min="${2:0}" max="${3:1}" step="${4:0.01}" value="${5:0.5}"></d-slider>',
    props: [
      { name: 'value', type: 'number', description: 'current slider value' },
      { name: 'min', type: 'number', description: 'minimum range value' },
      { name: 'max', type: 'number', description: 'maximum range value' },
      { name: 'step', type: 'number|string', description: 'step increment value ("any" for continuous input; prop default 0.01 while interaction snaps by 1 when integer bounds span > 2)' },
      { name: 'name', type: 'string', description: 'form field name' },
      { name: 'id', type: 'string', description: 'component identifier for data slider text binding' },
      { name: 'disabled', type: 'boolean', description: 'disable slider interactions and omit form value' },
      { name: 'thumbcolor', type: 'string', description: 'thumb color css value' },
      { name: 'fillcolor', type: 'string', description: 'active track fill color css value' },
      { name: 'trackcolor', type: 'string', description: 'inactive track background color css value' },
      { name: 'sfx', type: 'string', description: 'optional audio feedback url' },
      { name: 'error', type: 'string', description: 'validation error message' },
      { name: 'haptic', type: 'string', description: 'disables tactile vibration when set to false', values: ['false'] }
    ]
  },
  {
    tag: 'd-text-input',
    description: 'styled input field with prefix suffix and shortcuts',
    snippet: '<d-text-input name="${1:name}" placeholder="${2:placeholder}"></d-text-input>',
    props: [
      { name: 'type', type: 'string', description: 'html input type', values: ['text', 'email', 'password', 'number', 'search', 'tel', 'url'] },
      { name: 'autocomplete', type: 'boolean', description: 'browser autocomplete flag' },
      { name: 'name', type: 'string', description: 'form field name' },
      { name: 'id', type: 'string', description: 'component identifier' },
      { name: 'placeholder', type: 'string', description: 'placeholder text' },
      { name: 'value', type: 'string', description: 'initial text value' },
      { name: 'icon', type: 'string', description: 'icon class name' },
      { name: 'shortcut', type: 'string', description: 'keyboard shortcut to focus' },
      { name: 'disabled', type: 'boolean', description: 'disable user interaction and omit form value' },
      { name: 'readonly', type: 'boolean', description: 'prevent editing' },
      { name: 'min', type: 'string', description: 'minimum number value' },
      { name: 'max', type: 'string', description: 'maximum number value' },
      { name: 'step', type: 'string', description: 'number step interval' },
      { name: 'error', type: 'string', description: 'validation error message' },
      { name: 'haptic', type: 'string', description: 'disables tactile vibration when set to false', values: ['false'] }
    ]
  },
  {
    tag: 'd-toggle',
    description: 'segmented pill toggle button group for switching between mutual exclusive states',
    snippet: '<d-toggle name="${1:toggle}">\n\t<span>${2:option 1}</span>\n\t<span>${3:option 2}</span>\n</d-toggle>',
    props: [
      { name: 'name', type: 'string', description: 'form field name' },
      { name: 'value', type: 'number', description: 'zero-based index of selected option' },
      { name: 'activecolor', type: 'string', description: 'active pill background color css value' },
      { name: 'textcolor', type: 'string', description: 'inactive option text color css value' },
      { name: 'textactivecolor', type: 'string', description: 'active text color css value' },
      { name: 'bgcolor', type: 'string', description: 'toggle track background color css value' },
      { name: 'hovercolor', type: 'string', description: 'hover background color css value' },
      { name: 'id', type: 'string', description: 'component identifier' },
      { name: 'disabled', type: 'boolean', description: 'disables interaction and omits form value' },
      { name: 'error', type: 'string', description: 'validation error message' },
      { name: 'haptic', type: 'string', description: 'disables tactile vibration when set to false', values: ['false'] }
    ]
  },
  {
    tag: 'd-tooltip',
    description: 'hover and focus contextual hint with keyboard shortcut support and top layer positioning',
    snippet: '<d-tooltip text="${1:hint}" shortcut="${2:cmd+s}">\n\t<button class="btn btn-outline">${3:action}</button>\n</d-tooltip>',
    props: [
      { name: 'text', type: 'string', description: 'tooltip text content' },
      { name: 'shortcut', type: 'string', description: 'keyboard shortcut combination (e.g. cmd+s)' },
      { name: 'side', type: 'string', description: 'preferred placement side', values: ['top', 'bottom', 'left', 'right', 'inline-start', 'inline-end'] },
      { name: 'align', type: 'string', description: 'alignment along trigger axis', values: ['start', 'center', 'end'] },
      { name: 'delay', type: 'number', description: 'hover reveal delay in milliseconds' },
      { name: 'offset', type: 'number', description: 'pixel gap between trigger and tooltip' },
      { name: 'disabled', type: 'boolean', description: 'disables tooltip display' }
    ]
  },
  {
    tag: 'd-virtual-list',
    description: 'lightweight dom virtualization using content visibility and reachbottom detection',
    snippet: '<d-virtual-list item-size="${1:52px}">\n\t$0\n</d-virtual-list>',
    props: [
      { name: 'item-size', type: 'string', description: 'default height estimate for list items (e.g. 52px)' },
      { name: 'buffer', type: 'string', description: 'observer root margin for pre-rendering offscreen items' },
      { name: 'threshold', type: 'number', description: 'pixel distance from bottom to emit reachbottom' },
      { name: 'cooldown', type: 'number', description: 'throttle duration between reachbottom emissions in milliseconds' },
      { name: 'scroll-parent', type: 'string', description: 'css selector for custom scroll container' }
    ]
  }
];

module.exports = { COMPONENTS };
