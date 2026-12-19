@run
Feature: The run of the app
  A data app runs its script again after an action. The steps wait for that run to end on the app's own signals,
  never on a fixed time.

  Scenario: A page opened by its address finishes its first run
    Given I am on "/reports"
    Then the app should have finished running
    And I should see "Reports"
    And the app should show no error box

  Scenario: A long task shows its busy message while it runs
    Given I am on "/reports"
    And the app has finished running
    When I press "Build the report"
    Then the app should be running
    And the busy message "Building the report..." should be shown
    When I wait for the app to finish running
    Then the app should show the success message "The report is ready."

  Scenario: An action that starts a run is waited for before the next check
    Given I am on "/reports"
    When I press the "Check the link" button of the app
    Then the app should show the error message "The data source did not answer."
    And the app should show no success message

  Scenario: A failing script shows its error box
    Given I am on "/reports"
    When I press the "Divide the totals" button of the app
    Then the app should show the error box "ZeroDivisionError: division by zero"

  Scenario: Running the app again keeps the session
    Given I am on "/visit-counter"
    When I press the "Add one" button of the app
    And I run the app again
    Then the "Count" metric should be "1"
