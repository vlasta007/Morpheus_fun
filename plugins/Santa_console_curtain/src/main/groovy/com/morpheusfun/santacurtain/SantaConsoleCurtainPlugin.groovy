package com.morpheusfun.santacurtain

import com.morpheusdata.core.Plugin
import com.morpheusdata.model.OptionType

/**
 * Santa Console Curtain: hides the VM console behind a theater curtain that Santa pulls open.
 *
 * Settings live under Administration → Integrations → Plugins → Santa Console Curtain → Edit.
 */
class SantaConsoleCurtainPlugin extends Plugin {

    static final String PLUGIN_CODE = 'santa-console-curtain'

    /** Default regex (matched against the browser URL) used to recognise console pages and console links. */
    static final String DEFAULT_CONSOLE_PATTERN = '(/terminal|/console|novnc|guacamole|/vnc|/rdp|/ssh)'

    @Override
    String getCode() {
        return PLUGIN_CODE
    }

    @Override
    void initialize() {
        this.setName('Santa Console Curtain')
        this.setDescription('Hides the VM console behind a theater curtain that Santa pulls open.')
        this.setAuthor('Morpheus_fun')
        this.setSourceCodeLocationUrl('https://github.com/vlasta007/Morpheus_fun/tree/main/plugins/Santa_console_curtain')

        this.registerProvider(new SantaCurtainGlobalUIProvider(this, this.morpheus))

        this.settings << new OptionType(
            name: 'Enabled',
            code: 'santa-curtain-enabled',
            fieldName: 'enabled',
            fieldLabel: 'Enabled',
            displayOrder: 0,
            inputType: OptionType.InputType.CHECKBOX,
            defaultValue: 'on',
            helpText: 'Show Santa and the curtain when a VM console opens.'
        )
        this.settings << new OptionType(
            name: 'December only',
            code: 'santa-curtain-december-only',
            fieldName: 'decemberOnly',
            fieldLabel: 'December only',
            displayOrder: 1,
            inputType: OptionType.InputType.CHECKBOX,
            defaultValue: 'off',
            helpText: 'Only show the curtain during December (appliance time).'
        )
        this.settings << new OptionType(
            name: 'Console URL pattern',
            code: 'santa-curtain-console-pattern',
            fieldName: 'consolePattern',
            fieldLabel: 'Console URL pattern (regex)',
            displayOrder: 2,
            inputType: OptionType.InputType.TEXT,
            defaultValue: DEFAULT_CONSOLE_PATTERN,
            helpText: 'JavaScript regular expression matched against page and link URLs to detect the console.'
        )
        this.settings << new OptionType(
            name: 'Show duration',
            code: 'santa-curtain-show-seconds',
            fieldName: 'showSeconds',
            fieldLabel: 'Show duration (seconds)',
            displayOrder: 3,
            inputType: OptionType.InputType.TEXT,
            defaultValue: '12',
            helpText: 'How long Santa takes to open the curtain, 4–40 seconds. The show waits until the console window has loaded.'
        )
        this.settings << new OptionType(
            name: 'Santa size',
            code: 'santa-curtain-santa-percent',
            fieldName: 'santaPercent',
            fieldLabel: 'Santa size (% of console height)',
            displayOrder: 4,
            inputType: OptionType.InputType.TEXT,
            defaultValue: '28',
            helpText: 'Santa height as a percentage of the console area height, 10–70. Default 28.'
        )
        this.settings << new OptionType(
            name: 'Full animation with reduced motion',
            code: 'santa-curtain-full-motion',
            fieldName: 'fullMotion',
            fieldLabel: 'Full animation even when the OS asks for reduced motion',
            displayOrder: 5,
            inputType: OptionType.InputType.CHECKBOX,
            defaultValue: 'off',
            helpText: 'Browsers on Windows with animations turned off, or in Remote Desktop / Chrome Remote Desktop, ask for reduced motion. By default Santa then fades in and out instead of walking, with no snow. Turn this on to always show the walking Santa.'
        )
        this.settings << new OptionType(
            name: 'Debug logging',
            code: 'santa-curtain-debug',
            fieldName: 'debug',
            fieldLabel: 'Debug logging',
            displayOrder: 6,
            inputType: OptionType.InputType.CHECKBOX,
            defaultValue: 'on',
            helpText: 'Log [SantaCurtain] messages (page URL, detected consoles) to the browser console.'
        )
    }

    @Override
    void onDestroy() {
        // nothing to clean up
    }
}
