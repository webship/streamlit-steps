@session
Feature: What a session keeps across runs and pages

  Scenario: The count is kept across runs and pages, and starts again in a new session
    Given I am on "/visit-counter"
    Then the "Count" metric should be "0"
    When I press the "Add one" button of the app
    And I press the "Add one" button of the app
    And I press the "Add one" button of the app
    Then the "Count" metric should be "3"
    And I should see "The count is 3."
    When I go to the "Widgets" page of the app
    And I go to the "Visit counter" page of the app
    Then the "Count" metric should be "3"
    When I reload the page
    Then the "Count" metric should be "0"

  Scenario: Reset
    Given I am on "/visit-counter"
    When I press the "Add one" button of the app
    And I press the "Reset" button of the app
    Then the "Count" metric should be "0"
