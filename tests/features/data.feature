@data
Feature: Data grids, tables, metrics and charts

  Background:
    Given I am on "/"
    And the app has finished running

  Scenario: Metrics
    Then the "Orders" metric should be "333"
    And the "Revenue" metric should be "$33,300"
    And the "Orders" metric should go up by "+12%"
    And the "Returns" metric should go down by "-2"

  Scenario: Charts
    Then the "Revenue by month" chart should be shown
    And the "Orders by month" chart should be shown
    And the app should show 2 charts

  Scenario: A data grid
    When I show the "Data" tab of the app
    Then the "Sales" data grid should have 24 rows
    And the "Sales" data grid should have the columns "Region, Month, Orders, Revenue"
    And row 1 of the "Sales" data grid should show "1200" in "Revenue"
    And row 3 of the "Sales" data grid should show "East" in "Region"
    And the "Sales" data grid should have a row with "West" in "Region"
    And the "Sales" data grid should not have a row with "Central" in "Region"
    And the app should show no charts

  Scenario: A data grid follows the filter of the sidebar
    When I pick "North" in the "Region" drop-down
    And I show the "Data" tab of the app
    Then the "Sales" data grid should have 6 rows
    And the "Sales" data grid should not have a row with "South" in "Region"

  Scenario: A table
    When I show the "Stock" tab of the app
    Then the "Products" table should have 5 rows
    And the "Products" table should show "14" for "Desk lamp" in "In stock"
    And the "Products" table should show "0" for "Backpack" in "In stock"
    And the app should show the warning message "Out of stock: Backpack"
