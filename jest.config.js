module.exports = {
    testEnvironment: 'jsdom',
    testMatch: ['<rootDir>/tests/**/*.test.js'],
    moduleFileExtensions: ['js', 'html'],
    transform: {
        '\\.(js|html)$': '<rootDir>/tests/scriptTransform.js'
    },
    collectCoverageFrom: [
        'js/main.js',
        'main.js',
        'food-heroes-web/game.js',
        'protein_game.html'
    ],
    coveragePathIgnorePatterns: ['<rootDir>/tests/', '<rootDir>/node_modules/'],
    coverageReporters: ['text', 'lcov'],
    coverageThreshold: {
        global: {
            statements: 95,
            branches: 95,
            functions: 95,
            lines: 95
        }
    }
};
