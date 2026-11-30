// @ts-check
import { withPodfile } from 'expo/config-plugins'

// macOS does not allow nested sandboxes, so the Swift compiler must not start its own one for macros.
const MARKER = '# disable-swift-sandbox'
const SNIPPET = `    ${MARKER}
    installer.pods_project.targets.each do |target|
      target.build_configurations.each do |configuration|
        flags = configuration.build_settings['OTHER_SWIFT_FLAGS'] || '$(inherited)'
        configuration.build_settings['OTHER_SWIFT_FLAGS'] = "#{flags} -disable-sandbox" unless flags.include?('-disable-sandbox')
      end
    end
`

/** @type {import('expo/config-plugins').ConfigPlugin} */
export default (config) =>
  withPodfile(config, (podfileConfig) => {
    const { contents } = podfileConfig.modResults
    if (!contents.includes(MARKER)) {
      podfileConfig.modResults.contents = contents.replace(
        /post_install do \|installer\|\n/,
        (postInstallHeader) => postInstallHeader + SNIPPET,
      )
    }
    return podfileConfig
  })
