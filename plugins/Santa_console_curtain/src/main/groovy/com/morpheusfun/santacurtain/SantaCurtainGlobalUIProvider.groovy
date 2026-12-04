package com.morpheusfun.santacurtain

import com.morpheusdata.core.AbstractGlobalUIComponentProvider
import com.morpheusdata.core.MorpheusContext
import com.morpheusdata.core.Plugin
import com.morpheusdata.model.Account
import com.morpheusdata.model.User
import com.morpheusdata.views.HTMLResponse
import com.morpheusdata.views.ViewModel
import groovy.json.JsonOutput
import groovy.json.JsonSlurper

import java.time.LocalDate

/**
 * Injects the curtain script into every Morpheus page (main layout footer).
 *
 * The script itself decides when to raise the curtain:
 *  1. the current page URL looks like a console page → curtain over the whole page,
 *  2. a "Console" link/popup is opened from this page → curtain injected into the popup,
 *  3. a console widget (xterm / guacamole / noVNC canvas / console iframe) appears in this page → curtain over it.
 */
class SantaCurtainGlobalUIProvider extends AbstractGlobalUIComponentProvider {

    protected final Plugin plugin
    protected final MorpheusContext morpheusContext

    private String scriptSource

    SantaCurtainGlobalUIProvider(Plugin plugin, MorpheusContext morpheusContext) {
        this.plugin = plugin
        this.morpheusContext = morpheusContext
    }

    @Override
    MorpheusContext getMorpheus() {
        return morpheusContext
    }

    @Override
    Plugin getPlugin() {
        return plugin
    }

    @Override
    String getCode() {
        return 'santa-console-curtain-global-ui'
    }

    @Override
    String getName() {
        return 'Santa Console Curtain'
    }

    @Override
    Boolean show(User user, Account account) {
        Map settings = loadSettings()
        if (!isOn(settings.enabled, true)) {
            return false
        }
        if (isOn(settings.decemberOnly, false) && LocalDate.now().monthValue != 12) {
            return false
        }
        return true
    }

    @Override
    HTMLResponse renderTemplate(User user, Account account) {
        Map settings = loadSettings()
        Map config = [
            consolePattern: (settings.consolePattern ?: SantaConsoleCurtainPlugin.DEFAULT_CONSOLE_PATTERN).toString(),
            debug         : isOn(settings.debug, true),
            showSeconds   : parseSeconds(settings.showSeconds),
            santaPercent  : parsePercent(settings.santaPercent),
            fullMotion    : isOn(settings.fullMotion, false),
            pluginVersion : plugin.version ?: ''
        ]
        String script = 'window.__santaCurtainConfig = ' + JsonOutput.toJson(config) + ';\n' + loadScript()
        // never allow the inline script to terminate its own <script> tag
        script = script.replace('</script', '<\\/script')

        ViewModel<Map> model = new ViewModel<>()
        model.object = [script: script]
        return getRenderer().renderTemplate('hbs/santaCurtain', model)
    }

    // ---------------------------------------------------------------------------------------------

    private Map loadSettings() {
        try {
            String json = morpheusContext.getSettings(plugin).blockingGet()
            if (json) {
                Object parsed = new JsonSlurper().parseText(json)
                if (parsed instanceof Map) {
                    return (Map) parsed
                }
            }
        } catch (Throwable t) {
            System.err.println("[SantaCurtain] unable to read plugin settings: ${t.message}")
        }
        return [:]
    }

    private static boolean isOn(Object value, boolean defaultValue) {
        if (value == null || value.toString().trim().isEmpty()) {
            return defaultValue
        }
        String v = value.toString().trim().toLowerCase()
        return v in ['on', 'true', '1', 'yes']
    }

    private static int parseSeconds(Object value) {
        try {
            int s = Math.round(Double.parseDouble(value?.toString()?.trim() ?: '12')) as int
            return Math.min(Math.max(s, 4), 40)
        } catch (Exception ignored) {
            return 12
        }
    }

    private static int parsePercent(Object value) {
        try {
            int p = Math.round(Double.parseDouble(value?.toString()?.replace('%', '')?.trim() ?: '28')) as int
            return Math.min(Math.max(p, 10), 70)
        } catch (Exception ignored) {
            return 28
        }
    }

    private synchronized String loadScript() {
        if (scriptSource == null) {
            InputStream is = plugin.classLoader.getResourceAsStream('santa-curtain/santa-curtain.js')
            if (is == null) {
                is = SantaCurtainGlobalUIProvider.getResourceAsStream('/santa-curtain/santa-curtain.js')
            }
            scriptSource = is ? is.getText('UTF-8') : "console.warn('[SantaCurtain] script resource missing');"
        }
        return scriptSource
    }
}
