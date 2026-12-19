@layout
Feature: Sidebar, pages, tabs and expandable sections

  Scenario: The pages of the app in the sidebar
    Given I am on "/"
    Then the app should list the pages "Overview, Widgets, New order, Visit counter, Reports"
    And the current page of the app should be "Overview"
    When I go to the "Reports" page of the app
    Then the current page of the app should be "Reports"
    And I should see "Reports use the same data as the Overview page."

  Scenario: Closing and opening the sidebar
    Given I am on "/"
    Then the sidebar should be open
    And the sidebar should show "Filters"
    And the sidebar should not show "Delete everything"
    When I close the sidebar
    Then the sidebar should be closed
    When I open the sidebar
    Then the sidebar should be open

  Scenario: A drop-down in the sidebar changes the page
    Given I am on "/"
    When I pick "East" in the "Region" drop-down
    Then I should see "Showing: East"
    And the "Orders" metric should be "104"

  Scenario: Tabs
    Given I am on "/"
    Then the "Charts" tab of the app should be selected
    When I show the "Stock" tab of the app
    Then the "Stock" tab of the app should be selected
    And the "Stock" tab of the app should show "Out of stock: Backpack"

  Scenario: An expandable section
    Given I am on "/"
    Then the "About this data" section should be collapsed
    When I expand the "About this data" section
    Then the "About this data" section should be expanded
    And the "About this data" section should show "made up for the tests"
    When I collapse the "About this data" section
    Then the "About this data" section should be collapsed
